/* ═══════════════════════════════════════════════════════════════════════════
   tehfiz-puzzles.js — TehfizPuzzles — pz1 (15 Dec 2026), now pz34

   pz15: the Play buttons' labels are centred (Emad).

   pz14: also runs as the standalone Tehfiz Puzzles app (/puzzles/). With
   cfg.standalone the home IS the page: no ✕, Esc and Q leave it open, and the
   app adds its own top-bar buttons (cfg.topHtml) and cards below the games
   (cfg.homeExtra), whose data-a clicks go to cfg.onHomeAction. The picker's
   quick buttons show only the kinds the map has (a guest's map is all 'o',
   labelled cfg.memLabel). "Competing with other students" now says others.

   The Puzzles half of Practice & Puzzles, and the portion picker both halves
   use. Loaded by the viewer and the teacher app, after tehfiz-practice.js.

   · Portion picker (pickPortion): ONE picker. Quick buttons replace the
     selection: All memorised (the default) · New · Recent · Old · Clear ·
     Whole Quran (far right). Then refine: tap a juz to add or drop it; under
     "More detail" tap single pages, or add a stretch of verses with the app's
     own range picker (the custom range Practice always had). The selection
     can be several stretches; it is handed on as {a, b, only, label} — the
     same shape Recall and Spot drill already take (only = the verses).
     Memorised parts come from the memorisation map (cfg.mapPages: the 1208-
     character string, '-' 'o' 'r' 'n' per half page). The teacher app has no
     map for its own practice, so it gets Whole Quran and Clear only.
   · Spot the Spot: a passage of up to three ayahs, with no page number,
     surah name or ayah numbers. Guess the page (juz, then page) or the surah
     and ayah (juz, surah, then type the ayah). Scored like GeoGuessr: up to
     5,000 a passage, 5000·e^(−pages off ÷ 20); Surah & ayah measures in lines
     (15 a page) and gives 5,000 only for the exact ayah. The surah hint halves
     the points. 5 passages a round (25,000).
   · Catch the Flow: an ayah is shown; pick the one that follows from four
     (the others are nearby ayahs, so they sound right). 10 a round.
   · Twin Twisters (pz2): an ayah that has look-alikes elsewhere. The ayah
     before it is shown (or the surah's name, for an ayah 1), and the student
     picks the right wording from it and up to three twins. Then the words
     that differ are marked. 10 a round. The twins come from the Quranic
     Universal Library's "Similar Ayah" list (Tarteel; pairs scoring 60+),
     kept in /app/shared/data/twins.json as absolute ayah numbers and loaded
     only when the puzzle starts. Twins with the very same text (a repeated
     ayah) are left out: both would be right.

   Text comes from the app's own page cache (fetchPageCached → api.quran.com,
   kept in IndexedDB), so puzzles over pages already seen work offline.
   pz3 (15 Dec): Puzzles have their own space, the Puzzles home (Q): its own
   portion, a day streak forgiving one missed day a week, the games with best
   / last / rounds and a chart of recent rounds, milestones, recent rounds.
   The picker keeps a last selection per purpose (opts.key: practice or
   puzzles). Rounds record v:2, whole (over the whole Quran) and mode.

   Every round is kept on this device (tehfiz_puzzle_log) with each answer,
   so scores, streaks and best rounds can be worked out later from it. pz22
   also reports each round's score to Tehfiz (see report() below). pz26: the
   rounds of someone signed in come back on their other devices (syncRounds).

   Self-contained: namespace window.TehfizPuzzles, CSS prefix .tzq-, keys
   tehfiz_puzzle_*. Reads AYAH_COUNTS, SURAH_NAMES, JUZ_PAGES,
   PAGE_FIRST_VERSE_ABS, absVerse, verseFromAbs, keyAbs, juzForVerse from
   tehfiz-shared.js and TehfizMap (halfKeys) when the map module is loaded.
   ═══════════════════════════════════════════════════════════════════════════ */
/* pz16 (Emad chose look A, 16 Dec): the home is a game board. Each puzzle has its own colour
   and picture (the same in every theme, so a puzzle is always recognisable); the page, cards,
   top-bar rule, range outline and progress bars follow the app theme, light and dark. The
   streak sits in the top bar and a week card; a Next milestone card shows how far to go.
   pz17 (Emad approved the mock-ups, 16 Dec): the puzzles themselves in look A. A round wears its
   puzzle's colour (name chip, rule under the bar, progress squares, buttons); the ayah sits in a
   card; options are numbered tiles that turn green or red; a result bar gives the points. Round
   end: a score ring. Milestones, recent rounds, the milestones page, the celebration and the
   shared pictures follow, each milestone coloured by what it is for.
   pz18 (Emad): Recent rounds is as tall as Milestones and scrolls inside; See all opens a rounds
   page: every round, grouped by day with the day's count and best, a puzzle filter, earlier days
   on request.
   pz19 (Emad, 16 Dec): one Puzzles bar everywhere: logo, Tehfiz Puzzles, streak, the account
   button and ⚙ (and ✕ inside the apps). In the apps the account button mirrors the app's own
   (teacher initials [data-tsy="acct"], viewer #tclNavBtn) and ⚙ opens the app's Settings; the
   standalone page passes cfg.account() → {label, round} | null, cfg.onAccount, cfg.onSettings.
   Spot the Spot reveals with more life: a verdict word, points counting up, the meter filling,
   markers dropping onto the strip, the right page pulsing; "Spot on!" gets a stamp and a burst.
   Achievements apart from milestones: a milestone is reached once; a perfect round is an
   achievement that can be scored again and again, counted per puzzle (prefs.ach), with its own
   pop-up, share picture and caption ("I scored another 10 out of 10 in …"). The three
   perfect-round milestones are gone from the milestones list.
   pz34 (Emad): sounds from the first tap: their files are fetched when the home or a round opens, and Play is heard.
   pz33 (Emad): badgePop, the pop-up for a leaderboard badge, over the home or the end of a round.
   pz32: cfg.topHtml is told whether Competitive is on the screen, so the page can lock its range button.
   pz31 (Emad): badges for the leaderboard's top places, in the competitive milestones (drawn by tehfiz-compete.js).
   pz30 (Emad): "Competitive", with a label over the switch, which sits in the middle; competitive milestones
     of their own (see side()), and share pictures in that mode's look.
   pz29: Compete has a look of its own, and Spot the Spot there also asks for the surah and ayah.
   pz28 (Emad, 25 Dec): the milestone and achievement pop-ups show the picture that Share gives.
   pz27 (Emad, 25 Dec): competitive mode and sound. Blitz and Arcade are their own module,
     tehfiz-compete.js (plug, below): it makes its rounds out of these puzzles, whole Quran only, and
     draws its half of the home behind the Casual | Compete switch. A round of it is G with G.comp set;
     every place here that would treat it as a puzzle's round asks CP first. The sounds are
     tehfiz-sounds.js; on unless switched off (off at first in the teacher app), kept in prefs.snd.
     Without either module Puzzles works as before.
   pz26 (Emad, 24 Dec): puzzles follow the person. cfg.player() → {key, token, code} says who is playing: an
     adult's Google account, or a student's code (key 's:' + code, no name); code: of their own hifz record. Their rounds, range, milestones
     and counts are kept apart from anyone else's in this browser (keyOf), go to Tehfiz, and are there on
     their next device: rounds by syncRounds, the rest through TehfizCloud. A guest's stay in this browser,
     and join whoever signs in next (adopt). The answers themselves never leave the device.
   pz25 (Emad): no waiting between questions. The next three are made while one is being answered, and the
     first of each puzzle while the home is open (prepare, warmUp); pages are fetched side by side and
     each only once. Each answer's time is kept with it, and goes to Tehfiz with the round, where it is
     only counted, without a name: real numbers for the Blitz and Arcade timers (took, report).
   pz24 (Emad): Spot the Spot says that it asks for the first ayah: that ayah is tinted, the ones after it
     are lighter, a line above the passage says so, and the questions and the result name it.
   pz23 (walkthrough of 23 Dec, Z1–Z6, and what turned up while playing):
   · the first time, Play asks what you know (Juz 30, Juz 29–30, choose, Whole Quran) when there is
     no memorisation map, no range chosen and no round played (askFirst);
   · phones get a one-line description of each puzzle; until a full round is finished the puzzles
     come before the streak and milestone cards;
   · after an answer the result and the Next button are scrolled into view (showResult);
   · Spot the Spot: one step at a time (juz, then its pages or surahs, each folding the one before),
     only what is in the range, and the ayah box keeps what is typed (12 used to become 21);
      straight to the pages or surahs when the range is small (geoOf);
   · "Open it in the mushaf" really shows the mushaf (the Puzzles home used to stay over it) and
     pauses the round: a pill there goes back to it (pauseGame / resumeGame);
   · the points shown for a right answer include what the run added; the share sheet opens only once
     its picture and fonts are ready; the line about competing is gone.
   pz22 (Emad, 23 Dec): puzzle insights. Each round's puzzle, score and length (never the answers
   or the range) goes to POST /api/puzzles/rounds, where it is counted without a name, and kept for
   the person playing if they are signed in (pz26). Offline rounds wait in tehfiz_puzzle_queue.
   pz21 (review 18 Dec): TehfizJourney read through window, so vcheck's lint passes. No behaviour change.
   pz20 (Emad, 16 Dec): the Puzzles logo is حفظ on four tiles in the puzzle colours, read clockwise
   from the ayah marker at top left (۝ ح ف ظ). Letters are outlines (Cairo ExtraBold), so they
   look the same everywhere. The tiles pop in clockwise when Puzzles opens; the share pictures draw
   the same logo. */
(function () {
'use strict';
const VERSION = 'pz34';
const K_LOG = 'tehfiz_puzzle_log';     // [{id, up?, at, app, who, kind, mode, label, n, score, max, items:[{ref, guess, pts, hint}]}]; up: Tehfiz has it
const K_QUEUE = 'tehfiz_puzzle_queue';  // pz22: rounds not yet reported [{app, key, r}]
const K_CMS = 'tehfiz_puzzle_comp_ms';  // pz30: {competitive milestone: day}
const K_PREF = 'tehfiz_puzzle_prefs';  // {mode, tab, snd, portion:{a, b, only:[...]|null, label}, ms:{milestone: day}, ach:{kind:{n, last}}, seen:{blitz, arcade}}
const SYNC_V = 27;                     // pz27: read again from the start once, for rounds an older version did not know
const K_SYNC = 'tehfiz_puzzle_sync';   // pz26: {after, v}: how far this device has read the rounds Tehfiz keeps
const LOG_MAX = 2000, ITEMS_KEEP = 200;   // pz3: a longer history; answers kept for the latest 200 rounds
const HALVES = 1208, PAGES = 604;
const SPOT_N = 5, FLOW_N = 10, TWIN_N = 10, MAXP = 5000, DECAY = 20;
/* pz7: every puzzle round is out of 25,000 (Emad, 15 Dec). Catch the Flow and
   Twin Twisters: 2,000 a right answer, plus 500 × the longest run of right
   answers in a row (10 in a row = 20,000 + 5,000). */
const ROUND_MAX = 25000, PER_RIGHT = 2000, PER_RUN = 500;
const choiceScore = (right, run) => right * PER_RIGHT + run * PER_RUN;
const TWINS_URL = '/app/shared/data/twins.json?v=tw1';

let cfg = { app: 'viewer', mapPages: null, who: null, goVerse: null, pickRange: null, onClose: null, standalone: false, topHtml: null, homeExtra: null, onHomeAction: null, memLabel: null, player: null, cloudKeys: null, cloudApplied: null };
/* pz26: whose puzzles these are. One item for each person, a plain one for a guest. */
let ME = null;                                    // the key of the person the prefs in memory belong to
const player = () => { try { return (cfg.player && cfg.player()) || null; } catch (e) { return null; } };
const keyOf = (base, who) => (who ? base + ':' + who : base);
const readJ = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
const readPrefs = (who) => Object.assign({ mode: 'page' }, readJ(keyOf(K_PREF, who), {}));
let prefs = readPrefs(null);
const savePrefs = () => { try { localStorage.setItem(keyOf(K_PREF, ME), JSON.stringify(prefs)); } catch (e) { /* private mode */ } };
/* Signed in, out, or as someone else since the last look: their prefs, not the last person's. */
function settle() {
  const p = player(), k = (p && p.key) || null;
  if (k === ME) return false;
  if (k) adopt(k, p.code || null);
  ME = k; prefs = readPrefs(k); homeR = savedPortion();
  return true;
}
/* What was played here before signing in joins the person who signs in (and, once, what this browser held
   from before pz26). Rounds another student's code played stay where they are, for that code; a teacher's
   own rounds never go to a student. */
function adopt(k, own) {   // own: the code of their own hifz record, whose rounds were written down under it
  const all = readJ(K_LOG, []);
  const mine = (x) => x && (x.who ? x.who === own : !(k.startsWith('s:') && x.app === 'teacher'));
  const take = (Array.isArray(all) ? all : []).filter(mine), was = readJ(K_PREF, null);
  try {
    if (take.length) {
      const l = logRaw(k).concat(take.map((x) => { const y = Object.assign({}, x); delete y.up; return y; }));
      saveLog(l, k);
      const rest = all.filter((x) => x && !mine(x));
      if (rest.length) localStorage.setItem(K_LOG, JSON.stringify(rest)); else localStorage.removeItem(K_LOG);
    }
    if (was && (take.length || !readJ(K_LOG, null))) {
      const p = readJ(keyOf(K_PREF, k), null);
      localStorage.setItem(keyOf(K_PREF, k), JSON.stringify(p ? Object.assign({}, p, { ms: joinMs(p.ms, was.ms), ach: joinAch(p.ach, was.ach) }) : was));
      localStorage.removeItem(K_PREF);
    }
    const c = readJ(K_CMS, null); if (c && take.length) { localStorage.setItem(keyOf(K_CMS, k), JSON.stringify(joinMs(readJ(keyOf(K_CMS, k), {}), c))); localStorage.removeItem(K_CMS); }
  } catch (e) { /* storage full: tried again next time */ }
}
const codeNow = () => { try { return cfg.who ? cfg.who() : null; } catch (e) { return null; } };
/* Two devices' milestones and perfect rounds: the first day reached, the larger count. */
function joinMs(a, b) { const o = Object.assign({}, a || {}); Object.keys(b || {}).forEach((n) => { if (!o[n] || b[n] < o[n]) o[n] = b[n]; }); return o; }
function joinAch(a, b) {
  const o = {};
  [a || {}, b || {}].forEach((x) => Object.keys(x).forEach((k) => { const y = o[k] || { n: 0, last: null }, z = x[k] || {}; o[k] = { n: Math.max(y.n, z.n || 0), last: !y.last || (z.last && z.last > y.last) ? z.last || null : y.last }; }));
  return o;
}

const E = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const $ = (id) => document.getElementById(id);
/* pz27: competitive mode (tehfiz-compete.js) and sound (tehfiz-sounds.js) */
let CP = null;
const COMP = { blitz: { name: 'Blitz' }, arcade: { name: 'Arcade' } };
const kindName = (k) => (KINDS[k] || COMP[k] || {}).name || k;
const soundOn = () => (prefs.snd == null ? cfg.app !== 'teacher' : !!prefs.snd);
const sfx = (cue, o) => { if (window.TehfizSounds) TehfizSounds.play(cue, o); };
const sndBtn = (cls) => (window.TehfizSounds ? `<button class="${cls} tzq-snd" data-a="snd" aria-pressed="${soundOn()}" aria-label="Sound" title="Sound ${soundOn() ? 'on' : 'off'}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${soundOn() ? '<path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>' : '<path d="M17 9.5l5 5m0-5l-5 5"/>'}</svg></button>` : '');
function flipSound(redraw) {
  prefs.snd = !soundOn(); savePrefs();
  if (soundOn() && window.TehfizSounds) { TehfizSounds.wake(); sfx('tap'); }
  redraw();
}
const fmt = (n) => Math.round(n).toLocaleString('en');
const sname = (s) => (typeof SURAH_NAMES !== 'undefined' && SURAH_NAMES[s - 1]) || ('Surah ' + s);
const juzStart = (j) => JUZ_PAGES[j - 1];
const juzEnd = (j) => (j === 30 ? PAGES : JUZ_PAGES[j] - 1);
const juzOfPage = (p) => { let j = 1; for (let i = 0; i < 30; i++) if (JUZ_PAGES[i] <= p) j = i + 1; return j; };
function pageOfAbs(v) {   // the page a verse starts on
  let lo = 0, hi = PAGE_FIRST_VERSE_ABS.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (PAGE_FIRST_VERSE_ABS[m] <= v) lo = m; else hi = m - 1; }
  return lo + 1;
}
const refAbs = (v) => { const x = verseFromAbs(v); return x ? x.surah + ':' + x.ayah : ''; };

/* ── the memorisation map ─────────────────────────────────────────────────── */
function mapStr() {
  let p = null;
  try { p = cfg.mapPages ? cfg.mapPages() : null; } catch (e) { p = null; }
  return (typeof p === 'string' && p.length === HALVES && /[orn]/.test(p)) ? p : null;
}
function halfVerses(h) {   // [a, b] absolute verses of half page h
  if (window.TehfizMap && TehfizMap.halfKeys) { const k = TehfizMap.halfKeys(h); return [keyAbs(k[0]), keyAbs(k[1])]; }
  const pg = Math.floor(h / 2) + 1, a = PAGE_FIRST_VERSE_ABS[pg - 1], end = (pg < PAGES ? PAGE_FIRST_VERSE_ABS[pg] : 6237) - 1;
  const span = end - a + 1, cut = a + Math.floor(span / 2);
  return span < 2 ? [a, end] : (h % 2 ? [cut, end] : [a, cut - 1]);
}

/* ── the portion picker ───────────────────────────────────────────────────── */
// sel: Set of half pages, extra: [[a, b], …] stretches of verses added by hand.
let PK = null;          // the open picker: {sel, extra, juz, more, done}
const lastSel = {};      // the last selection, per purpose (practice / puzzles), kept for the next time
const QUICK = [['mem', 'All memorised'], ['n', 'New'], ['r', 'Recent'], ['o', 'Old'], ['clear', 'Clear']];
function quickSet(q, m) {
  const s = new Set();
  if (q === 'all') { for (let h = 0; h < HALVES; h++) s.add(h); return s; }
  if (q === 'clear' || !m) return s;
  for (let h = 0; h < HALVES; h++) { const c = m[h]; if (q === 'mem' ? (c === 'o' || c === 'r' || c === 'n') : c === q) s.add(h); }
  return s;
}
const sameSet = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));
function juzHalves(j) { const out = []; for (let h = (juzStart(j) - 1) * 2; h <= juzEnd(j) * 2 - 1; h++) out.push(h); return out; }
function labelOf(sel, extra, m) {
  if (sel.size === HALVES) return 'Whole Quran';
  if (m && sel.size && !extra.length) {
    for (const [q, n] of [['mem', 'All memorised'], ['n', 'New lesson'], ['r', 'Recent'], ['o', 'Old']]) if (sameSet(sel, quickSet(q, m))) return n;
  }
  const parts = [];
  const full = [];
  let left = new Set(sel);
  for (let j = 1; j <= 30; j++) { const hs = juzHalves(j); if (hs.every((h) => sel.has(h))) { full.push(j); hs.forEach((h) => left.delete(h)); } }
  if (full.length) {
    const runs = []; full.forEach((j) => { const r = runs[runs.length - 1]; if (r && r[1] === j - 1) r[1] = j; else runs.push([j, j]); });
    parts.push('Juz ' + runs.map((r) => (r[0] === r[1] ? r[0] : r[0] + '–' + r[1])).join(', '));
  }
  if (left.size) {
    const pages = new Set([...left].map((h) => Math.floor(h / 2) + 1));
    if (pages.size === 1) parts.push('p. ' + [...pages][0]); else parts.push(pages.size + ' pages');
  }
  extra.forEach(([a, b]) => parts.push(refAbs(a) + (b !== a ? '–' + refAbs(b) : '')));
  return parts.join(' + ') || 'Nothing chosen';
}
/* pz19 (Emad): "All memorised" (and New / Recent / Old) is exactly the memorised ayahs, not the whole of
   a half page or surah that is only partly memorised. The map keeps which ayahs (TehfizMap mp5:
   "1-7,20"); cfg.mapAyahs() gives them, else the viewer's TehfizJourney map. A memorised half with no
   ayahs listed counts whole, as the map itself does. */
const QNAME = { mem: 'All memorised', n: 'New lesson', r: 'Recent', o: 'Old' };
const QOF = { 'All memorised': 'mem', 'New lesson': 'n', Recent: 'r', Old: 'o', Memorised: 'mem' };
function mapAyahBits() {
  let t = null;
  try {
    if (cfg.mapAyahs) t = cfg.mapAyahs();
    else { const J = window.TehfizJourney, j = J && J.map && J.map(); t = j && j.ayahs; }   // pz21: through window (lint)
  } catch (e) { t = null; }
  if (typeof t !== 'string' || !t || !/^\d{1,4}(-\d{1,4})?(,\d{1,4}(-\d{1,4})?)*$/.test(t)) return null;
  const b = new Uint8Array(6237);
  t.split(',').forEach((part) => { const [x, y] = part.split('-').map(Number); const z = y == null ? x : y; if (x >= 1 && z <= 6236 && x <= z) b.fill(1, x, z + 1); });
  return b;
}
function toRange(sel, extra, label) {
  if (sel.size === HALVES) return { a: 1, b: 6236, only: null, label: 'Whole Quran' };
  const only = new Set();
  const m = QOF[label] ? mapStr() : null, bits = m ? mapAyahBits() : null;
  [...sel].sort((x, y) => x - y).forEach((h) => {
    const [a, b] = halfVerses(h);
    let any = false;
    if (bits && /[orn]/.test(m[h])) for (let v = a; v <= b; v++) if (bits[v]) { any = true; break; }
    for (let v = a; v <= b; v++) if (!any || bits[v]) only.add(v);
  });
  extra.forEach(([a, b]) => { for (let v = Math.min(a, b); v <= Math.max(a, b); v++) only.add(v); });
  if (!only.size) return null;
  let a = 6237, b = 0; only.forEach((v) => { if (v < a) a = v; if (v > b) b = v; });
  // one unbroken stretch needs no list
  return { a, b, only: (b - a + 1 === only.size) ? null : only, label };
}
function fromRange(r) {   // a range handed in (e.g. last lesson's parts) → halves it covers fully or partly
  const sel = new Set();
  if (!r || !r.a) return sel;
  if (r.a === 1 && r.b === 6236 && !r.only) { for (let h = 0; h < HALVES; h++) sel.add(h); return sel; }
  for (let h = 0; h < HALVES; h++) {
    const [a, b] = halfVerses(h);
    for (let v = a; v <= b; v++) if (v >= r.a && v <= r.b && (!r.only || r.only.has(v))) { sel.add(h); break; }
  }
  return sel;
}
function pickPortion(cur, done, opts) {
  injectCss();
  const m = mapStr();
  const key = (opts && opts.key) || 'practice', ls = lastSel[key];
  let sel;
  if (ls) sel = new Set(ls.sel);
  else if (cur && cur.a) sel = fromRange(cur);
  else sel = m ? quickSet('mem', m) : new Set();
  PK = { sel, key, extra: ls ? ls.extra.slice() : [], juz: null, more: false, done, title: (opts && opts.title) || 'Practise which part?' };
  let s = $('tzqPick');
  if (!s) {
    s = document.createElement('div'); s.id = 'tzqPick'; s.className = 'tzq-sheet';
    s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-label', 'Choose a portion');
    document.body.appendChild(s);
    s.addEventListener('click', onPickClick);
  }
  drawPick();
  s.classList.add('open');
  const f = s.querySelector('.tzq-set'); if (f) f.focus();
}
function pickOpen() { const s = $('tzqPick'); return !!(s && s.classList.contains('open')); }
function closePick(r) {
  const s = $('tzqPick'); if (s) { s.classList.remove('open'); s.innerHTML = ''; }
  const d = PK && PK.done; PK = null;
  if (d) d(r || null);
}
function cellStat(j, m, sel) {
  const hs = juzHalves(j); let on = 0, o = 0, r = 0, n = 0;
  hs.forEach((h) => { if (sel.has(h)) on++; const c = m ? m[h] : '-'; if (c === 'o') o++; else if (c === 'r') r++; else if (c === 'n') n++; });
  return { on, all: hs.length, o, r, n };
}
function bar(st) {   // the juz's memorisation, as a thin bar under the number
  const t = st.all;
  const seg = (k, c) => (st[k] ? `<i class="tzq-m${c}" style="width:${(st[k] / t * 100).toFixed(1)}%"></i>` : '');
  return `<span class="tzq-bar">${seg('o', 'o')}${seg('r', 'r')}${seg('n', 'n')}</span>`;
}
function drawPick() {
  const s = $('tzqPick'); if (!s || !PK) return;
  const m = mapStr(), sel = PK.sel;
  const q = QUICK.filter(([k]) => k === 'clear' || (m && (k === 'mem' || (quickSet(k, m).size && quickSet(k, m).size < quickSet('mem', m).size))));   // pz14: only kinds the map has, and not one that is all of it
  let cells = '';
  for (let j = 1; j <= 30; j++) {
    const st = cellStat(j, m, sel);
    const cls = st.on === st.all ? ' full' : st.on ? ' part' : '';
    cells += `<button class="tzq-jz${cls}${PK.juz === j ? ' cur' : ''}${m && !(st.o + st.r + st.n) ? ' no' : ''}" data-j="${j}" aria-pressed="${st.on === st.all}" aria-label="Juz ${j}${st.on ? ', ' + (st.on === st.all ? 'chosen' : 'partly chosen') : ''}">${j}${m ? bar(st) : ''}</button>`;
  }
  let more = '';
  if (PK.more) {
    const j = PK.juz || 1;
    let pgs = '';
    for (let p = juzStart(j); p <= juzEnd(j); p++) {
      const h0 = (p - 1) * 2, a = sel.has(h0), b = sel.has(h0 + 1);
      const c = m ? (m[h0] !== '-' ? m[h0] : m[h0 + 1]) : '-';
      pgs += `<button class="tzq-pg${a && b ? ' on' : a || b ? ' half' : ''} tzq-c${c === '-' ? 'x' : c}" data-p="${p}" aria-pressed="${a && b}">${p}</button>`;
    }
    more = `<div class="tzq-more">
      <div class="tzq-pghead">Pages of juz ${j}<span class="tzq-note"> · tap a juz above to see its pages</span></div>
      <div class="tzq-pgs">${pgs}</div>
      ${cfg.pickRange ? `<div class="tzq-row"><button class="tzq-btn tzq-sm" data-a="addv">+ Verses by surah and ayah…</button>${PK.extra.map(([a, b], i) => `<span class="tzq-chip">${E(refAbs(a) + (a !== b ? '–' + refAbs(b) : ''))}<button data-x="${i}" aria-label="Remove">×</button></span>`).join('')}</div>` : ''}
    </div>`;
  }
  const label = labelOf(sel, PK.extra, m);
  const has = sel.size || PK.extra.length;
  s.innerHTML = `<div class="tzq-card tzq-pick">
    <div class="tzq-head"><b>${E(PK.title)}</b><span class="tzq-sp"></span><kbd class="tzq-k">Esc</kbd></div>
    <div class="tzq-quick">${q.map(([k, n]) => `<button class="tzq-btn tzq-sm" data-q="${k}">${n}</button>`).join('')}<span class="tzq-sp"></span><button class="tzq-btn tzq-sm" data-q="all">Whole Quran</button></div>
    ${m ? `<div class="tzq-legend">${m.includes('o') ? `<span class="tzq-lo">${E(cfg.memLabel || 'Old')}</span>` : ''}${m.includes('r') ? '<span class="tzq-lr">Recent</span>' : ''}${m.includes('n') ? '<span class="tzq-ln">New</span>' : ''}<span class="tzq-ls">Chosen</span></div>` : '<div class="tzq-note">Tap a juz to choose it, or tap Whole Quran.</div>'}
    <div class="tzq-map">${cells}</div>
    <button class="tzq-link" data-a="more" aria-expanded="${PK.more}">${PK.more ? 'Less detail ▴' : 'More detail ▾'}</button>
    ${more}
    <div class="tzq-foot"><span class="tzq-sum">${has ? E(label) : 'Nothing chosen yet'}</span><span class="tzq-sp"></span>
      <button class="tzq-btn" data-a="cancel">Cancel</button><button class="tzq-btn tzq-pri tzq-set" data-a="set" ${has ? '' : 'disabled'}>Set <kbd>↵</kbd></button></div>
  </div>`;
}
function onPickClick(e) {
  const s = $('tzqPick');
  if (e.target === s) { closePick(null); return; }
  const b = e.target.closest('button'); if (!b || !PK) return;
  const m = mapStr();
  if (b.dataset.q) { PK.sel = quickSet(b.dataset.q, m); PK.extra = []; }
  else if (b.dataset.j) {
    const j = +b.dataset.j, hs = juzHalves(j);
    if (hs.some((h) => PK.sel.has(h))) hs.forEach((h) => PK.sel.delete(h));
    else { const mem = m ? hs.filter((h) => m[h] !== '-') : []; (mem.length ? mem : hs).forEach((h) => PK.sel.add(h)); }
    PK.juz = j;
  } else if (b.dataset.p) {
    const h0 = (+b.dataset.p - 1) * 2;
    if (PK.sel.has(h0) && PK.sel.has(h0 + 1)) { PK.sel.delete(h0); PK.sel.delete(h0 + 1); } else { PK.sel.add(h0); PK.sel.add(h0 + 1); }
  } else if (b.dataset.x != null) { PK.extra.splice(+b.dataset.x, 1); }
  else if (b.dataset.a === 'more') { PK.more = !PK.more; if (!PK.juz) PK.juz = firstChosenJuz(); }
  else if (b.dataset.a === 'addv') { addVerses(); return; }
  else if (b.dataset.a === 'cancel') { closePick(null); return; }
  else if (b.dataset.a === 'set') { setPick(); return; }
  drawPick();
}
function firstChosenJuz() { for (let j = 1; j <= 30; j++) if (juzHalves(j).some((h) => PK.sel.has(h))) return j; return 1; }
function setPick() {
  if (!PK) return;
  const m = mapStr();
  const r = toRange(PK.sel, PK.extra, labelOf(PK.sel, PK.extra, m));
  if (!r) return;
  lastSel[PK.key] = { sel: new Set(PK.sel), extra: PK.extra.slice() };
  closePick(r);
}
function addVerses() {
  const keep = PK, s = $('tzqPick');
  s.classList.remove('open');   // the app's range picker goes on top
  cfg.pickRange(null, (x) => {
    PK = keep;
    if (x && x.a && x.b) PK.extra.push([Math.min(x.a, x.b), Math.max(x.a, x.b)]);
    s.classList.add('open'); drawPick();
  });
}
function pickKey(e) {
  if (!pickOpen() || !PK) return false;
  if (window.TehfizRange && TehfizRange.isOpen && TehfizRange.isOpen()) return false;
  if (e.key === 'Escape') { closePick(null); return true; }
  if (e.key === 'Enter' && !(e.target && e.target.closest && e.target.closest('button'))) { setPick(); return true; }
  return false;
}

/* ── Quran text, from the app's page cache ───────────────────────────────── */
const pageMemo = new Map(), pageBusy = new Map();
function pageVerses(p) {   // pz25: asked for twice while it loads, a page is fetched once
  if (p < 1 || p > PAGES) return Promise.resolve([]);
  if (pageMemo.has(p)) return Promise.resolve(pageMemo.get(p));
  if (!pageBusy.has(p)) pageBusy.set(p, loadPage(p).finally(() => pageBusy.delete(p)));
  return pageBusy.get(p);
}
async function loadPage(p) {
  if (typeof fetchPageCached !== 'function') throw new Error('no page source');
  const d = await fetchPageCached(p);
  const vs = (d && d.verses) || [];
  if (!vs.length) return vs;
  pageMemo.set(p, vs);
  if (pageMemo.size > 60) pageMemo.delete(pageMemo.keys().next().value);
  return vs;
}
const wordsOf = (v) => (v.words || []).filter((w) => w.char_type_name === 'word');
async function verse(abs, noFonts) {   // {abs, s, a, text, words:[...], page, line}
  const x = verseFromAbs(abs); if (!x) return null;
  const key = x.surah + ':' + x.ayah, p0 = pageOfAbs(abs);
  for (const p of [p0, p0 - 1, p0 + 1]) {
    const vs = await pageVerses(p);
    const v = vs.find((y) => y.verse_key === key);
    if (v) {
      const ws = wordsOf(v), w0 = ws[0] || {};
      const keep = ws.filter((w) => w.text_uthmani || w.text);
      const words = keep.map((w) => w.text_uthmani || w.text);
      // pz5: each word's King Fahd (QCF v2) glyph and its page font, as the mushaf draws it
      const glyphs = keep.map((w) => ({ c: w.code_v2 || '', p: w.v2_page || w.page_number || p }));
      if (!noFonts) await qcfFonts(glyphs);
      return { abs, s: x.surah, a: x.ayah, text: v.text_uthmani || words.join(' '), words, glyphs, page: w0.page_number || v.page_number || p, line: w0.line_number || 8 };
    }
  }
  return null;
}
const posLines = (v) => (v.page - 1) * 15 + (v.line - 1);
/* pz5: puzzle text is drawn in the mushaf's own fonts (QCF v2, one per page, loaded
   by the app's loadQcfFonts), so it reads exactly as on the page. Where a glyph or
   its font is missing, that word falls back to the Uthmani text. */
const fontOk = new Set();
async function qcfFonts(glyphs) {
  if (typeof loadQcfFonts !== 'function') return;
  const need = [...new Set(glyphs.filter((g) => g.c).map((g) => g.p))].filter((p) => !fontOk.has(p));
  if (!need.length) return;
  try { await loadQcfFonts(need); } catch (e) { /* offline: Uthmani text instead */ }
  // the app's own list of faces that really loaded (fonts.check() says yes for a face that does not exist)
  need.forEach((p) => { if (typeof loadedQcfFonts !== 'undefined' && loadedQcfFonts.has('qcf-p' + p + '-v2')) fontOk.add(p); });
}
// words i0..i1-1 of a verse; marks = indexes to highlight
function qtext(v, i0, i1, marks) {
  const n = v.words.length, a = Math.max(0, i0 || 0), b = Math.min(n, i1 == null ? n : i1);
  const out = [];
  for (let i = a; i < b; i++) {
    const g = v.glyphs && v.glyphs[i];
    let w = g && g.c && fontOk.has(g.p) ? `<span class="tzq-q" style="font-family:'qcf-p${g.p}-v2'">${E(g.c)}</span>` : `<span class="tzq-u">${E(v.words[i])}</span>`;
    if (marks && marks.has(i)) w = `<mark class="tzq-dw">${w}</mark>`;
    out.push(w);
  }
  return out.join(' ');
}
const SEP = ' <span class="tzq-sep" aria-hidden="true">۞</span> ';
const MORE = ' <span class="tzq-ell">…</span>';

/* ── the game screen ─────────────────────────────────────────────────────── */
let G = null;     // the game being played
const KINDS = {
  where: { name: 'Spot the Spot', n: SPOT_N },
  flow: { name: 'Catch the Flow', n: FLOW_N },
  twins: { name: 'Twin Twisters', n: TWIN_N },
  ends: { name: 'Seal the Deal', n: 10 },   // pz8; named by Emad (pz9)
};
const CHOICE = new Set(['flow', 'twins', 'ends']);   // pick one of four
function portionVerses(r) {
  const out = [];
  if (r.only) r.only.forEach((v) => out.push(v)); else for (let v = r.a; v <= r.b; v++) out.push(v);
  return out;
}
function newGame(kind, r) {
  const g = { kind, mode: kind === 'where' ? prefs.mode : null, range: r, pool: portionVerses(r), n: 0, score: 0, items: [], used: new Set(), bad: new Set(), cur: null, streak: 0, best: 0, busy: false, ready: [], dealt: 0, fly: 0, waits: [] };
  if (kind === 'where') g.geo = geoOf(g.pool, g.mode);
  return g;
}
function start(kind, r) {
  if (!KINDS[kind] || !r) return;
  injectCss();
  dropPaused();
  if (G) G.over = true;
  const key = rangeKey(r, kind);
  if (warm[kind] && warm[kind].key === key) { G = warm[kind]; delete warm[kind]; } else G = newGame(kind, r);
  Object.assign(G, { range: r, at: Date.now(), who: codeNow(), pk: (player() || {}).key || null });
  mount();
  sfx('page');   // pz34
  next();
}
const sndReady = () => { if (window.TehfizSounds && TehfizSounds.ready) TehfizSounds.ready(); };
function mount() {
  let root = $('tzqGame');
  if (!root) {
    root = document.createElement('div'); root.id = 'tzqGame'; root.className = 'tzq-game';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    document.body.appendChild(root);
    root.addEventListener('click', onGameClick);
    root.addEventListener('input', onGameInput);
  }
  root.setAttribute('aria-label', KINDS[G.kind].name);
  root.classList.add('open');
  document.body.classList.add('tzq-on');
  sndReady();   // pz34: a challenge link opens a round with no home before it
}
function isOpen() { const r = $('tzqGame'); return !!(r && r.classList.contains('open')); }
function close() {
  const r = $('tzqGame'); if (r) { r.classList.remove('open'); r.innerHTML = ''; }
  document.body.classList.remove('tzq-on');
  if (G && G.items.length && !G.saved) save();
  if (G) { G.over = true; if (G.comp) CP.stop(G); }
  G = null;
  redrawHome();
  if (homeOn) warmSoon();
}
/* pz23: "Open it in the mushaf" pauses the round. The mushaf shows with a pill that goes back to the
   round; Q or Puzzles in the menu go back to it too. Starting another round, or the pill's ✕, ends it
   (it is kept as unfinished, as closing it always did). */
function pauseGame() {
  const r = $('tzqGame'); if (r) { r.classList.remove('open'); r.innerHTML = ''; }
  document.body.classList.remove('tzq-on');
  closeHome();
  G.paused = true;
  const p = document.createElement('div'); p.id = 'tzqBack'; p.className = 'tzq-back tzq-c-' + G.kind;
  p.innerHTML = `<button data-b="go">‹ Back to ${E(KINDS[G.kind].name)} <small>${G.n} of ${KINDS[G.kind].n} done</small></button><button data-b="x" aria-label="End the round">✕</button>`;
  p.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.b === 'go') resumeGame(); else dropPaused(); });
  document.body.appendChild(p);
}
function removePill() { const p = $('tzqBack'); if (p) p.remove(); }
function resumeGame() {
  if (!G || !G.paused) return;
  G.paused = false; removePill();
  home();   // under the round, so that ending it lands on Puzzles
  mount(); draw(); showResult();
  const f = document.querySelector('#tzqGame [data-a="next"]'); if (f) f.focus({ preventScroll: true });
}
function dropPaused() {
  removePill();
  if (G && G.paused) { if (G.items.length && !G.saved) save(); G.over = true; G = null; }
}
// pz23: the result and Next on the screen after an answer, without hiding the top of the result
function showResult() {
  const g = $('tzqGame'); if (!g) return;
  const r = g.querySelector('.tzq-res'), a = g.querySelector('.tzq-body > .tzq-acts'), top = g.querySelector('.tzq-top');
  if (!r || !a) return;
  const over = a.getBoundingClientRect().bottom + 12 - g.clientHeight; if (over <= 0) return;
  const room = r.getBoundingClientRect().top - (top ? top.offsetHeight : 0) - 10;
  g.scrollBy({ top: Math.max(0, Math.min(over, room)), behavior: lessMotion() ? 'auto' : 'smooth' });
}
function randomPick(g, test) {
  if (g.force) return !test || test(g.force) ? g.force : null;   // pz27: a competitive round says which ayah
  // fresh ayahs first; once every one that fits has been used, they come round again
  const fits = g.pool.filter((v) => !g.bad.has(v) && (!test || test(v)));
  if (!fits.length) return null;
  const fresh = fits.filter((v) => !g.used.has(v));
  const from = fresh.length ? fresh : fits;
  return from[Math.floor(Math.random() * from.length)];
}
/* pz25: questions are made ahead. While one is being answered, the next AHEAD are fetched and drawn up,
   so Next shows one at once. g.ready holds them; g.dealt counts every question made for the round. */
const AHEAD = 3;
const makeKind = (g) => (g.kind === 'where' ? makeWhere(g) : g.kind === 'flow' ? makeFlow(g) : g.kind === 'ends' ? makeEnds(g) : makeTwins(g));
async function makeOne(g) {   // a page that will not load (offline, never seen) → try another spot, a few times
  for (let t = 0; t < (g.kind === 'twins' || g.kind === 'ends' ? 12 : 4); t++) {
    try { const c = await makeKind(g); if (c) return c; } catch (e) { /* another */ }
    if (g.over) return null;
  }
  return null;
}
function prepare(g, want) {   // two at a time, so quick answers do not catch up; resolves once there is one, or none to be had
  g.want = Math.max(g.want || 0, want); g.stop = false;
  fill(g);
  return new Promise((r) => { if (g.ready.length || !g.fly) r(); else g.waits.push(r); });
}
function fill(g) { while (!g.over && !g.stop && g.fly < 2 && g.ready.length + g.fly < g.want && g.dealt + g.fly < KINDS[g.kind].n) make(g); }
async function make(g) {
  g.fly++;
  const c = await makeOne(g);
  g.fly--;
  if (c) { g.ready.push(c); g.dealt++; }
  if (!c || c.none) g.stop = true;   // no luck: not again until the next question asks
  fill(g);
  if (g.ready.length || !g.fly) g.waits.splice(0).forEach((r) => r());
}
async function next() {
  if (!G) return;
  if (G.comp) { CP.next(G); return; }
  const g = G;   // pz23: closed (or another round started) while a page was loading: this one stops
  if (g.n >= KINDS[g.kind].n) { summary(); return; }
  if (!g.ready.length) {
    g.cur = null; g.busy = true; draw();
    await prepare(g, 1);
    if (G !== g) return;
    g.busy = false;
  }
  g.cur = g.ready.shift() || { error: true };
  draw();
  if (g.n) sfx('page');
  const g0 = $('tzqGame'); if (g0) g0.scrollTop = 0;   // pz23: each question from its top
  g.cur.t0 = performance.now(); g.cur.away = 0;   // pz25: answering time starts when the question shows
  if (!g.cur.error && !g.cur.none) prepare(g, AHEAD);
}
/* pz25: how long an answer took, in ms: from the question showing to the answer, without loading
   (the question is ready before it shows) and without time the page was hidden. */
function took(c) { return c.t0 == null ? undefined : Math.max(0, Math.round(performance.now() - c.t0 - (c.away || 0))); }
let hidAt = null;
function onVisible() {
  if (homeOn && document.visibilityState === 'visible') syncRounds();   // pz26
  if (document.hidden) { hidAt = performance.now(); return; }
  const c = G && G.cur; if (hidAt != null && c && !c.done && c.t0 != null) c.away += performance.now() - Math.max(hidAt, c.t0);
  hidAt = null;
}
/* pz25: the first question of each puzzle is made while the Puzzles home is open, so Play shows it at
   once. Kept until the range or the mode changes. Not on a data saver or a very slow connection. */
const warm = {};
const rangeKey = (r, kind) => { let h = 0; if (r.only) r.only.forEach((v) => { h = (h + v * v) % 1e9; }); return [r.a, r.b, r.only ? r.only.size : '', h, kind === 'where' ? prefs.mode : ''].join('|'); };
let warming = false;
async function warmUp() {
  const n = navigator.connection;
  if (warming || navigator.onLine === false || (n && (n.saveData || /2g/.test(n.effectiveType || '')))) return;
  if (compTab()) { CP.warm(); return; }   // pz27
  warming = true;
  try {
    loadTwins().catch(() => 0); loadEnds().catch(() => 0);
    for (const k of Object.keys(KINDS)) {
      if (!homeOn || !homeR || isOpen() || newHere()) break;
      const key = rangeKey(homeR, k);
      if (warm[k] && warm[k].key === key) continue;
      const g = newGame(k, homeR); g.key = key; warm[k] = g;
      await prepare(g, 1);
      if (!g.ready.length && warm[k] === g) delete warm[k];
    }
  } finally { warming = false; }
}
let warmT = null;
function warmSoon() { clearTimeout(warmT); warmT = setTimeout(warmUp, 400); }

/* Spot the Spot ─────────────────────────────────────────────────────────── */
/* pz23: what a range offers as answers. pages and surahs (surah → [first, last] ayah in the range) are
   only those in it, by juz for the juz step. flat = small enough to go straight to its pages or surahs. */
function geoOf(pool, mode) {
  const pages = new Set(), juz = new Set(), surahs = new Map(), inJuz = new Map();
  pool.forEach((v) => {
    const x = verseFromAbs(v), p = pageOfAbs(v), j = mode === 'page' ? juzOfPage(p) : juzForVerse(x.surah, x.ayah);
    pages.add(p); juz.add(j);
    const s = surahs.get(x.surah); if (!s) surahs.set(x.surah, [x.ayah, x.ayah]); else { s[0] = Math.min(s[0], x.ayah); s[1] = Math.max(s[1], x.ayah); }
    if (!inJuz.has(j)) inJuz.set(j, new Set()); inJuz.get(j).add(x.surah);
  });
  const oneJuz = new Set([...pages].map(juzOfPage)).size === 1;
  return { pages, juz, surahs, inJuz, flat: oneJuz || (mode === 'page' ? pages.size <= 24 : surahs.size <= 8), one: mode === 'page' ? pages.size < 2 : pool.length < 2 };
}
async function makeWhere(g) {
  if (g.geo.one) return { none: true };
  const v0 = randomPick(g); if (!v0) return null;
  g.used.add(v0);
  const first = await verse(v0, true); if (!first) return null;
  const vs = [first];
  let words = first.words.length;
  for (let k = 1; k < 3 && words < 14; k++) {
    const x = verseFromAbs(v0 + k); if (!x || x.surah !== first.s) break;
    const nv = await verse(v0 + k, true); if (!nv) break;
    vs.push(nv); words += nv.words.length;
  }
  await qcfFonts([].concat(...vs.map((v) => v.glyphs)));
  let shown = vs.length > 1 ? `<span class="tzq-ask1">${qtext(first)}</span><span class="tzq-after">${SEP}${vs.slice(1).map((v) => qtext(v)).join(SEP)}</span>` : qtext(first);   // pz24
  if (first.words.length > 40) shown = qtext(first, 0, 30) + MORE;
  return { v: first, vs, html: shown, gj: null, gp: null, gs: g.mode === 'ayah' && g.geo.surahs.size === 1 ? first.s : null, ga: null, hint: false, done: false, res: null };
}
function whereReady(c) { return G.mode === 'page' ? !!c.gp : !!(c.gs && c.ga >= 1 && c.ga <= AYAH_COUNTS[c.gs - 1]); }
const decay = (pagesOff) => Math.round(MAXP * Math.exp(-pagesOff / DECAY));
async function checkWhere() {
  const c = G.cur; if (!c || c.done || !whereReady(c) || G.busy) return;
  const ms = took(c);   // pz25
  const ans = c.v;
  let pts, gPos, aPos, msg, guessRef;
  if (G.mode === 'page') {
    const d = Math.abs(c.gp - ans.page);
    pts = decay(d); gPos = c.gp; aPos = ans.page; guessRef = 'p. ' + c.gp;
    msg = `You said page ${c.gp}: ${d === 0 ? 'exactly right' : d + ' page' + (d === 1 ? '' : 's') + ' away'}.`;
  } else {
    G.busy = true; draw();
    let gv = null; try { gv = await verse(absVerse(c.gs, c.ga), true); } catch (e) { gv = null; }
    G.busy = false; if (!G || G.cur !== c) return;
    const exact = c.gs === ans.s && c.ga === ans.a;
    const gl = gv ? posLines(gv) : (pageOfAbs(absVerse(c.gs, c.ga)) - 1) * 15 + 7;
    const lines = Math.abs(gl - posLines(ans));
    pts = exact ? MAXP : decay(lines / 15);
    gPos = gl / 15 + 1; aPos = posLines(ans) / 15 + 1; guessRef = c.gs + ':' + c.ga;
    const far = exact ? 'exactly right'
      : c.gs === ans.s ? `same surah, ${Math.abs(c.ga - ans.a)} ayah${Math.abs(c.ga - ans.a) === 1 ? '' : 's'} off`
      : lines >= 30 ? `about ${Math.round(lines / 15)} pages away` : `about ${Math.max(1, lines)} line${lines === 1 ? '' : 's'} away`;
    msg = `You said ${E(sname(c.gs))} ${c.gs}:${c.ga}: ${far}.`;
  }
  if (c.hint) pts = Math.round(pts / 2);
  c.done = true; c.res = { pts, gPos, aPos, msg }; sfx(pts >= 4000 ? 'right' : 'wrong');
  G.score += pts; G.n++;
  G.items.push({ ref: ans.s + ':' + ans.a, page: ans.page, guess: guessRef, pts, hint: c.hint, ms });
  if (G.mode === 'page' && juzOfPage(c.gp) !== juzOfPage(ans.page)) c.gj = juzOfPage(ans.page);
  draw();
  animWhere(c);   // pz19
  showResult();   // pz23
}
// pz19: the verdict over the points
function verdict(pts, hint) {
  const f = pts / (hint ? MAXP / 2 : MAXP);
  return pts === MAXP ? 'Spot on!' : f >= 0.95 ? 'So close!' : f >= 0.8 ? 'Close!' : f >= 0.5 ? 'Not far' : f >= 0.25 ? 'Warm' : 'Far off';
}
const lessMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
// pz19: points count up once, the first time the result shows
function animWhere(c) {
  if (!c || !c.res || c.res.seen) return;
  c.res.seen = true;
  if (lessMotion()) return;
  const el = document.querySelector('#tzqGame .tzq-big[data-count]'); if (!el) return;
  const to = +el.dataset.count, t0 = performance.now(), dur = 300 + 600 * (to / MAXP);
  const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); if (!el.isConnected) return; el.textContent = '+' + fmt(Math.round(to * e)); if (k < 1) requestAnimationFrame(step); };
  setTimeout(() => requestAnimationFrame(step), 250);
  if (to === MAXP) setTimeout(() => burst(70), 350); else if (to >= 4500) setTimeout(() => burst(24), 450);
}
// pz19: a small burst from the result, for a close guess (confetti is for the round's end)
function burst(n) {
  const host = document.querySelector('#tzqGame .tzq-res'); if (!host) return;
  const box = document.createElement('div'); box.className = 'tzq-burst'; box.setAttribute('aria-hidden', 'true');
  const C = ['#2f6fb0', '#e0a526', '#187a62', '#ff8a3d', '#8a3d74'];
  let h = '';
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * (n > 40 ? 160 : 90);
    h += `<i style="--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d - 30).toFixed(0)}px;background:${C[i % C.length]};animation-delay:${(Math.random() * 0.12).toFixed(2)}s;${i % 2 ? 'border-radius:50%;' : ''}"></i>`; }
  box.innerHTML = h; host.appendChild(box); setTimeout(() => box.remove(), 1400);
}
function stripHtml(gPos, aPos) {
  const mn = Math.min(gPos, aPos), mx = Math.max(gPos, aPos), pad = Math.max(3, (mx - mn) * 0.25);
  let A = Math.max(1, mn - pad), B = Math.min(PAGES, mx + pad);
  if (B - A < 12) { const c = (A + B) / 2; A = Math.max(1, c - 6); B = Math.min(PAGES, A + 12); A = Math.max(1, B - 12); }
  const X = (p) => ((p - A) / (B - A) * 100).toFixed(2);
  return `<div class="tzq-strip" aria-hidden="true"><span class="gap" style="left:${X(mn)}%;width:${(X(mx) - X(mn)).toFixed(2)}%"></span><span class="mk you" style="left:${X(gPos)}%"></span><span class="mk ans" style="left:${X(aPos)}%"></span></div>
    <div class="tzq-stripl"><span>p. ${Math.round(A)}</span><span><b class="you">●</b> your guess &nbsp; <b class="ans">◆</b> the right place</span><span>p. ${Math.round(B)}</span></div>`;
}
const askAyah = (c) => (c.vs.length > 1 ? `Which ayah of ${sname(c.gs)} is the first one?` : `Which ayah of ${sname(c.gs)} is it?`);   // pz24
function whereHtml() {
  const c = G.cur, m = mapStr(), ans = c.v, geo = G.geo;
  if (c.none) return G.mode === 'page'
    ? `<div class="tzq-wait">Everything in this range is on one page, so there is nothing to find. Choose a bigger range, or guess the surah and ayah instead.<div class="tzq-acts tzq-cacts2b"><button class="tzq-btn" data-a="ayahmode">Play by surah &amp; ayah</button><button class="tzq-btn tzq-pri" data-a="portion">Change range</button></div></div>`
    : `<div class="tzq-wait">This range is a single ayah, so there is nothing to find. Choose a bigger one.<div class="tzq-acts tzq-cacts2b"><button class="tzq-btn tzq-pri" data-a="portion">Change range</button></div></div>`;
  // pz23 (Emad): one step at a time, and only what is in the range: juz → its pages (or surahs → ayah).
  // Choosing folds the step before into the next one's heading, with Change to go back.
  const head = (t, a, l) => `<div class="tzq-pghead tzq-shead"><span>${E(t)}</span>${a && !c.done ? `<button class="tzq-btn tzq-sm" data-a="${a}">${l}</button>` : ''}</div>`;
  const many = c.vs.length > 1;
  const needJuz = !geo.flat && !c.gj && !c.gs;
  let box = '';
  if (needJuz) {
    if (!c.done) box = `<div class="tzq-map">${[...geo.juz].sort((x, y) => x - y).map((j) => `<button class="tzq-jz" data-gj="${j}" aria-label="Juz ${j}">${j}${m ? bar(cellStat(j, m, new Set())) : ''}</button>`).join('')}</div>`;
  } else if (G.mode === 'page') {
    const list = [];
    if (geo.flat) { geo.pages.forEach((p) => list.push(p)); if (!geo.pages.has(ans.page)) list.push(ans.page); list.sort((x, y) => x - y); }
    else for (let p = juzStart(c.gj); p <= juzEnd(c.gj); p++) list.push(p);
    const pgs = list.map((p) => { const out = !geo.pages.has(p) && p !== ans.page;
      return `<button class="tzq-pg${out ? ' out' : ''}${c.gp === p ? ' sel' : ''}${c.done && p === ans.page ? ' ans' + (c.res && !c.res.seen ? ' pulse' : '') : ''}${c.done && p === c.gp && p !== ans.page && c.res && !c.res.seen ? ' miss' : ''}" data-gp="${p}" aria-label="Page ${p}" ${out ? 'disabled' : ''} ${c.done ? 'tabindex="-1"' : ''}>${p}</button>`; }).join('');
    box = `<div class="tzq-more">${geo.flat ? head(geo.juz.size === 1 ? 'Pages of juz ' + [...geo.juz][0] : 'Pages in your range') : head('Pages of juz ' + c.gj, 'rejuz', 'Change juz')}<div class="tzq-pgs">${pgs}</div></div>`;
  } else if (!c.gs) {
    if (!c.done) {   // pz29: in Arcade the time can run out here
    const ss = (geo.flat ? [...geo.surahs.keys()] : [...(geo.inJuz.get(c.gj) || [])]).sort((x, y) => x - y);
    box = `<div class="tzq-more">${geo.flat ? head('Surahs in your range') : head('Surahs in juz ' + c.gj, 'rejuz', 'Change juz')}
      <div class="tzq-row">${ss.map((s) => `<button class="tzq-part" data-gs="${s}">${s} ${E(sname(s))}</button>`).join('')}</div></div>`; }
  } else if (!c.done) {
    const n = AYAH_COUNTS[c.gs - 1], [lo, hi] = geo.surahs.get(c.gs) || [1, n];
    box = `<div class="tzq-more">${head('Surah ' + c.gs + ' ' + sname(c.gs), geo.surahs.size > 1 ? 'resurah' : '', 'Change surah')}
      <label class="tzq-ayah">Ayah <input id="tzqAyah" type="number" inputmode="numeric" min="1" max="${n}" value="${c.ga || ''}" placeholder="?"> <span class="tzq-note">of ${n}${lo > 1 || hi < n ? `, your range has ${lo === hi ? lo : lo + '–' + hi}` : ''}</span></label></div>`;
  }
  const step = c.done ? '' : needJuz ? (many ? 'Which juz is the first ayah in?' : 'Which juz is it in?') : G.mode === 'page' ? (!c.gp ? (many ? 'Which page does the first ayah start on?' : 'Which page does it start on?') : 'Check your guess') : (!c.gs ? (many ? 'Which surah is the first ayah from?' : 'Which surah is it from?') : !c.ga ? askAyah(c) : 'Check your guess');
  const anim = c.res && !c.res.seen && !lessMotion();
  const res = G.comp ? CP.result(G) : c.res ? `<div class="tzq-res ${c.res.pts >= 4000 ? 'ok' : c.res.pts >= 1500 ? 'mid' : 'no'}${anim ? ' tzq-wanim' : ''}${c.res.pts === MAXP ? ' exact' : ''}">
      <div class="tzq-vrow"><span class="tzq-verdict ${c.res.pts >= 4000 ? 'good' : c.res.pts >= 1500 ? 'mid' : 'far'}">${verdict(c.res.pts, c.hint)}</span></div>
      <b class="tzq-big ${c.res.pts >= 4000 ? 'good' : c.res.pts >= 1500 ? 'mid' : 'far'}" data-count="${c.res.pts}">+${anim ? '0' : fmt(c.res.pts)}</b>
      <div class="tzq-meter"><i style="width:${(c.res.pts / MAXP * 100).toFixed(1)}%"></i></div>
      ${stripHtml(c.res.gPos, c.res.aPos)}
      <div>${many ? 'The first ayah' : 'It'} is <b>${E(sname(ans.s))} ${ans.s}:${ans.a}</b>, page ${ans.page}, juz ${juzOfPage(ans.page)}. ${c.res.msg}${c.hint ? ' The hint halved the points.' : ''}</div>
      ${cfg.goVerse ? `<div><button class="tzq-btn tzq-sm" data-a="open">Open it in the mushaf</button></div>` : ''}
    </div>` : '';
  const kb = G.mode === 'ayah' ? 'Enter' : 'Space';
  return `${many ? `<div class="tzq-note tzq-askn">Find the <b>first ayah</b>, the highlighted one. ${c.vs.length > 2 ? 'The ayahs after it are' : 'The ayah after it is'} only there to help.</div>` : ''}<div class="tzq-passage" dir="rtl" lang="ar">${c.html}${c.hint ? `<span class="tzq-hint" dir="ltr">${E(sname(ans.s))}</span>` : ''}</div>
    ${step ? `<div class="tzq-step">${E(step)}</div>` : ''}
    ${box}
    ${res}
    ${G.comp ? CP.acts(G) : `<div class="tzq-acts">${c.done || G.geo.surahs.size === 1 ? '' : `<button class="tzq-btn" data-a="hint" ${c.hint ? 'disabled' : ''}>Hint: show the surah <kbd>H</kbd></button>`}<span class="tzq-sp"></span>
      <button class="tzq-btn tzq-pri" data-a="${c.done ? 'next' : 'check'}" ${c.done || whereReady(c) ? '' : 'disabled'}>${c.done ? (G.n >= KINDS[G.kind].n ? 'See the round' : 'Next passage') : 'Check'} <kbd>${kb}</kbd></button></div>`}`;
}

/* Catch the Flow ────────────────────────────────────────────────────────── */
function opening(ws, k) { return ws.length <= k ? ws.join(' ') : ws.slice(0, k).join(' ') + ' …'; }
async function makeFlow(g) {
  const ok = (v) => { const x = verseFromAbs(v), y = verseFromAbs(v + 1); return x && y && x.surah === y.surah; };
  const v0 = randomPick(g, ok); if (!v0) return null;
  g.used.add(v0);
  const [cue, nxt] = await Promise.all([verse(v0, true), verse(v0 + 1, true)]);
  if (!cue || !nxt) return null;
  // the wrong choices: other ayahs close by, so they sound like they belong
  const near = [];
  for (let d = 2; d <= 14 && near.length < 12; d++) for (const v of [v0 + d, v0 - d + 1]) { if (v >= 1 && v <= 6236 && v !== v0 && v !== v0 + 1) near.push(v); }
  const pool = [];
  for (let i = 0; i < near.length && pool.length < 8; i += 8) for (const x of await Promise.all(near.slice(i, i + 8).map((v) => verse(v, true).catch(() => null)))) {
    if (!x || pool.length >= 8) continue;
    if (x.text === nxt.text || x.text === cue.text) continue;   // repeated ayahs would be right too
    if (pool.some((y) => y.text === x.text)) continue;
    pool.push(x);
  }
  if (pool.length < 3) return null;
  const sameSurah = pool.filter((x) => x.s === cue.s), other = pool.filter((x) => x.s !== cue.s);
  const wrong = shuffle(sameSurah, g.rnd).concat(shuffle(other, g.rnd)).slice(0, 3);
  const opts = shuffle([nxt].concat(wrong), g.rnd);
  await qcfFonts([].concat(...[cue].concat(opts).map((v) => v.glyphs)));   // pz25: only for what is shown
  // show as many opening words as it takes for the four to read differently
  let k = 6;
  while (k < 40 && new Set(opts.map((o) => opening(o.words, k))).size < opts.length) k += 2;
  const cueText = cue.words.length > 45 ? '<span class="tzq-ell">…</span> ' + qtext(cue, cue.words.length - 35) : qtext(cue);
  return { cue, nxt, answer: nxt, opts, k, cueText, pick: null, done: false };
}
function shuffle(a, rnd) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor((rnd || Math.random)() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function pickFlow(i) {
  const c = G.cur; if (!c || c.done || G.busy || !c.opts || !c.opts[i]) return;
  if (G.comp) { CP.pick(G, i); return; }
  c.pick = i; c.done = true; const ms = took(c);
  const right = c.opts[i] === c.answer;
  G.n++; if (right) { G.right = (G.right || 0) + 1; G.streak++; G.best = Math.max(G.best, G.streak); } else G.streak = 0;
  const was = G.score; G.score = choiceScore(G.right || 0, G.best); c.gain = G.score - was;
  const q = G.kind === 'flow' ? c.cue : G.kind === 'ends' ? c.v : c.answer;
  sfx(!right ? 'wrong' : G.kind === 'ends' ? 'seal' : G.streak > 2 ? 'run' : 'right');
  G.items.push({ ref: q.s + ':' + q.a, guess: c.opts[i].s + ':' + c.opts[i].a, pts: right ? 1 : 0, ms });
  draw();
  showResult();   // pz23
}
// pz23: what the answer really added: the points, and the run's when it grew the longest run
function gainHtml(c) {
  const run = (c.gain || PER_RIGHT) - PER_RIGHT;
  return `<span class="tzq-ptchip">+${fmt(PER_RIGHT)}</span>${run > 0 ? `<span class="tzq-ptchip tzq-ptrun">Run +${fmt(run)}</span>` : ''}`;
}

/* Twin Twisters ─────────────────────────────────────────────────────────── */
let TW = null, twLoading = null;
function loadTwins() {
  if (TW) return Promise.resolve(TW);
  if (!twLoading) twLoading = fetch(TWINS_URL).then((r) => { if (!r.ok) throw new Error('twins ' + r.status); return r.json(); })
    .then((d) => { const m = new Map(); Object.keys(d).forEach((k) => { if (k[0] === '_') return; const a = d[k], out = []; for (let i = 0; i < a.length; i += 2) out.push([a[i], a[i + 1]]); m.set(+k, out); }); TW = m; return m; })
    .catch((e) => { twLoading = null; throw e; });
  return twLoading;
}
// the words of a that are not in their longest common run with b (indexes)
function diffIdx(a, b) {
  const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const keep = new Set(); let i = 0, j = 0;
  while (i < n && j < m) { if (a[i] === b[j]) { keep.add(i); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  const out = new Set(); for (let k = 0; k < n; k++) if (!keep.has(k)) out.add(k);
  return out;
}
async function makeTwins(g) {
  const T = await loadTwins();
  if (!g.pool.some((v) => T.has(v) && !g.bad.has(v))) return { none: true };
  const v0 = randomPick(g, (v) => T.has(v)); if (!v0) return null;
  g.used.add(v0);
  const pv = verseFromAbs(v0 - 1), list = T.get(v0).map(([t]) => t);
  const get = (v) => verse(v, true).catch(() => null);
  const [ans, prev, ...got] = await Promise.all([verse(v0, true), pv && pv.surah === verseFromAbs(v0).surah ? verse(v0 - 1, true) : null, ...list.slice(0, 4).map(get)]);
  if (!ans) return null;
  const twins = [];
  for (let i = 0; i < list.length && twins.length < 3; i++) {
    const x = i < got.length ? got[i] : await get(list[i]);
    if (!x || x.text === ans.text || twins.some((y) => y.text === x.text)) continue;
    twins.push(x);
  }
  if (!twins.length) { g.bad.add(v0); return null; }   // only exact repeats: nothing to tell apart
  await qcfFonts([].concat(...[ans, prev].concat(twins).filter(Boolean).map((v) => v.glyphs)));
  const opts = shuffle([ans].concat(twins), g.rnd);
  // what differs: each twin against the answer, and the answer against every twin
  const diff = new Map();
  opts.forEach((o) => {
    if (o === ans) { const u = new Set(); twins.forEach((t) => diffIdx(ans.words, t.words).forEach((k) => u.add(k))); diff.set(o, u); }
    else diff.set(o, diffIdx(o.words, ans.words));
  });
  const cueText = prev ? (prev.words.length > 45 ? '<span class="tzq-ell">…</span> ' + qtext(prev, prev.words.length - 35) : qtext(prev)) : '';
  return { answer: ans, opts, diff, prev, cueText, pick: null, done: false };
}
/* Seal the Deal (pz8, pz10) ─────────────────────────────────────────────────
   An ayah with its ending hidden; pick the ending from four.
   /app/shared/data/endings.json (en2, built by make-endings-v2.py) gives each
   asked ayah its ending: from the nearest natural start of the closing phrase
   (والله / إن الله / فإن الله / وهو …), or from a known formula when the ayah
   ends in one (كذلك يبين الله …, إن في ذلك لآيات …, فانظر كيف كان عاقبة …), so
   all the endings of a formula compete with each other. d lists, per ayah,
   the wrong options in order of closeness: same formula, same words before
   the ending, near-variants (لقوي عزيز / قوي عزيز), the same close with another
   opening, the same opening, the same last word. Each choice is drawn from an
   ayah that ends with it. */
const ENDS_URL = '/app/shared/data/endings.json?v=en2';
let EN = null, enLoading = null;
function loadEnds() {
  if (EN) return Promise.resolve(EN);
  if (!enLoading) enLoading = fetch(ENDS_URL).then((r) => { if (!r.ok) throw new Error('endings ' + r.status); return r.json(); })
    .then((d) => { EN = { e: d.e.map((x) => ({ n: x[0], disp: x[1], ayahs: x[2], c: x[3] || x[2].length })), x: d.x, d: d.d || {} }; return EN; })
    .catch((e) => { enLoading = null; throw e; });
  return enLoading;
}
async function endingOf(fi, prefer) {   // the family's ending, as drawn from one of its ayahs: {html, s, a}
  const f = EN.e[fi], sorted = f.ayahs.slice().sort((x, y) => (pageMemo.has(pageOfAbs(y)) ? 1 : 0) - (pageMemo.has(pageOfAbs(x)) ? 1 : 0));
  for (const ab of (prefer ? [prefer] : []).concat(sorted.slice(0, 3))) {
    const v = await verse(ab); if (!v || v.words.length <= f.n) continue;
    return { fam: fi, html: qtext(v, v.words.length - f.n), s: v.s, a: v.a, abs: v.abs };
  }
  return null;
}
async function makeEnds(g) {
  const D = await loadEnds();
  if (!g.pool.some((v) => D.x[v] != null && !g.bad.has(v))) return { none: true };
  const v0 = randomPick(g, (v) => D.x[v] != null); if (!v0) return null;
  g.used.add(v0);
  const fi = D.x[v0], f = D.e[fi];
  const cand = (D.d[v0] || []).filter((i) => i !== fi);
  const pickN = cand.slice(0, 2).concat(shuffle(cand.slice(2, 6), g.rnd).slice(0, 1)).map((i) => ({ i }));
  if (pickN.length < 2) { g.bad.add(v0); return null; }
  const gotP = Promise.all(pickN.map((x) => endingOf(x.i).catch(() => null)));   // pz25: fetched along with the ayah
  const v = await verse(v0); if (!v) return null;
  if (v.words.length < f.n + 3) { g.bad.add(v0); return null; }   // too little ayah left to go on
  const right = { fam: fi, html: qtext(v, v.words.length - f.n), s: v.s, a: v.a, abs: v.abs };
  // pz10: the closest two wrong options always, the third from the next few, so a round does not repeat itself
  // (pickN, above). drawn from their own ayahs, all at once; if any of those pages cannot be had (offline), every choice
  // is shown in the plain text instead, so that the right one never stands out by its font
  const got = await gotP;
  let opts = [right].concat(got.filter(Boolean));
  if (got.some((o) => !o)) {
    const plain = (fi2) => ({ fam: fi2, html: `<span class="tzq-u">${E(D.e[fi2].disp)}</span>`, s: verseFromAbs(D.e[fi2].ayahs[0]).surah, a: verseFromAbs(D.e[fi2].ayahs[0]).ayah });
    right.html = plain(fi).html;
    opts = [right].concat(pickN.map((x) => plain(x.i)));
  }
  const cut = v.words.length - f.n, from = Math.max(0, cut - 30);
  const cueHtml = (from ? '<span class="tzq-ell">…</span> ' : '') + qtext(v, from, cut) + ' <span class="tzq-blank" aria-label="the ending">' + '⋯'.repeat(3) + '</span>';
  return { v, answer: right, opts: shuffle(opts, g.rnd), cueHtml, pick: null, done: false };
}
function endsHtml() {
  const c = G.cur;
  if (c.none) return `<div class="tzq-wait">None of the ayahs in this portion end with one of the shared endings. Choose a bigger one.<div class="tzq-acts"><button class="tzq-btn tzq-pri" data-a="portion">Change portion</button></div></div>`;
  const a = c.answer, ok = c.done && c.opts[c.pick] === a;
  return `<div class="tzq-step">${E(sname(c.v.s))}, ayah ${c.v.a}: how does it end?</div>
    <div class="tzq-passage" dir="rtl" lang="ar">${c.done ? qtext(c.v, Math.max(0, c.v.words.length - EN.e[a.fam].n - 30)) : c.cueHtml}</div>
    <div class="tzq-opts">${c.opts.map((o, i) => {
      const cls = !c.done ? '' : o === a ? ' right' : i === c.pick ? ' wrong' : ' dim';
      return `<button class="tzq-opt${cls}" data-o="${i}" ${c.done ? 'tabindex="-1"' : ''}>${optBadge(c, o, i, a)}<span dir="rtl" lang="ar">${o.html}</span>${c.done ? `<small>${o === a ? 'this ayah' : 'as in ' + o.s + ':' + o.a}</small>` : ''}</button>`;
    }).join('')}</div>
    ${G.comp ? CP.result(G) : c.done ? `<div class="tzq-res ${ok ? 'ok' : 'no'}"><b class="tzq-big ${ok ? 'good' : 'far'}">${ok ? 'Right!' : 'Not this time'}</b>${ok ? gainHtml(c) : ''}
      <div>${EN.e[a.fam].c === 1 ? 'Only this ayah ends this way.' : EN.e[a.fam].c + ' ayahs end this way.'}${G.streak > 1 ? ` ${G.streak} in a row.` : ''}</div>
      ${cfg.goVerse ? `<div><button class="tzq-btn tzq-sm" data-a="open">Open it in the mushaf</button></div>` : ''}</div>` : ''}
    ${G.comp ? CP.acts(G) : `<div class="tzq-acts"><span class="tzq-sp"></span>${c.done ? `<button class="tzq-btn tzq-pri" data-a="next">${G.n >= KINDS[G.kind].n ? 'See the round' : 'Next ayah'} <kbd>Space</kbd></button>` : `<span class="tzq-note tzq-keys">Pick with 1–${c.opts.length} or tap</span>`}</div>`}`;
}
function twinsHtml() {
  const c = G.cur;
  if (c.none) return `<div class="tzq-wait">There are no look-alike ayahs in this portion. Choose a bigger one.<div class="tzq-acts"><button class="tzq-btn tzq-pri" data-a="portion">Change portion</button></div></div>`;
  const a = c.answer, right = c.done && c.opts[c.pick] === a;
  const words = (o) => qtext(o, 0, null, c.done ? c.diff.get(o) : null);
  return `<div class="tzq-step">${E(sname(a.s))}, ayah ${a.a}: which wording is it?</div>
    ${c.prev ? `<div class="tzq-note">It comes after:</div><div class="tzq-passage tzq-small" dir="rtl" lang="ar">${c.cueText}</div>` : `<div class="tzq-note">It opens the surah.</div>`}
    <div class="tzq-opts">${c.opts.map((o, i) => {
      const cls = !c.done ? '' : o === a ? ' right' : i === c.pick ? ' wrong' : ' dim';
      return `<button class="tzq-opt${cls}" data-o="${i}" ${c.done ? 'tabindex="-1"' : ''}>${optBadge(c, o, i, a)}<span dir="rtl" lang="ar">${words(o)}</span>${c.done ? `<small>${o.s}:${o.a}</small>` : ''}</button>`;
    }).join('')}</div>
    ${G.comp ? CP.result(G) : c.done ? `<div class="tzq-res ${right ? 'ok' : 'no'}"><b class="tzq-big ${right ? 'good' : 'far'}">${right ? 'Right!' : 'Not this time'}</b>${right ? gainHtml(c) : ''}
      <div>${E(sname(a.s))} ${a.s}:${a.a} is the one marked right. The marked words are where its twin${c.opts.length > 2 ? 's differ' : ' differs'}${c.opts.filter((o) => o !== a).map((o) => ' (' + o.s + ':' + o.a + ')').join('')}.${G.streak > 1 ? ` ${G.streak} in a row.` : ''}</div>
      ${cfg.goVerse ? `<div><button class="tzq-btn tzq-sm" data-a="open">Open it in the mushaf</button></div>` : ''}</div>` : ''}
    ${G.comp ? CP.acts(G) : `<div class="tzq-acts"><span class="tzq-note">Look-alikes from the Quranic Universal Library</span><span class="tzq-sp"></span>${c.done ? `<button class="tzq-btn tzq-pri" data-a="next">${G.n >= KINDS[G.kind].n ? 'See the round' : 'Next ayah'} <kbd>Space</kbd></button>` : `<span class="tzq-note tzq-keys">Pick with 1–${c.opts.length} or tap</span>`}</div>`}`;
}
function flowHtml() {
  const c = G.cur;
  const right = c.done && c.opts[c.pick] === c.nxt;
  return `<div class="tzq-step">What comes next?</div>
    <div class="tzq-passage" dir="rtl" lang="ar">${c.cueText}</div>
    <div class="tzq-opts">${c.opts.map((o, i) => {
      const cls = !c.done ? '' : o === c.nxt ? ' right' : i === c.pick ? ' wrong' : ' dim';
      return `<button class="tzq-opt${cls}" data-o="${i}" ${c.done ? 'tabindex="-1"' : ''}>${optBadge(c, o, i, c.nxt)}<span dir="rtl" lang="ar">${c.done && o === c.nxt ? qtext(o) : qtext(o, 0, c.k) + (o.words.length > c.k ? MORE : '')}</span>${c.done ? `<small>${o.s}:${o.a}</small>` : ''}</button>`;
    }).join('')}</div>
    ${G.comp ? CP.result(G) : c.done ? `<div class="tzq-res ${right ? 'ok' : 'no'}"><b class="tzq-big ${right ? 'good' : 'far'}">${right ? 'Right!' : 'Not this time'}</b>${right ? gainHtml(c) : ''}
      <div>${E(sname(c.cue.s))} ${c.cue.s}:${c.cue.a} is followed by ${c.nxt.s}:${c.nxt.a}${G.streak > 1 ? ` · ${G.streak} in a row` : ''}.</div>
      ${cfg.goVerse ? `<div><button class="tzq-btn tzq-sm" data-a="open">Open it in the mushaf</button></div>` : ''}</div>` : ''}
    ${G.comp ? CP.acts(G) : `<div class="tzq-acts"><span class="tzq-sp"></span>${c.done ? `<button class="tzq-btn tzq-pri" data-a="next">${G.n >= KINDS[G.kind].n ? 'See the round' : 'Next ayah'} <kbd>Space</kbd></button>` : '<span class="tzq-note tzq-keys">Pick with 1–4 or tap</span>'}</div>`}`;
}

/* shared frame ──────────────────────────────────────────────────────────── */
// pz17: one square per question: ticked, crossed, or (Spot the Spot) filled by how close it was
function pipsHtml(num) {
  const K = KINDS[G.kind]; let h = '';
  for (let i = 0; i < K.n; i++) {
    const x = G.items[i];
    if (x) {
      if (G.kind === 'where') { const f = x.pts / MAXP; h += `<i class="${f >= 0.5 ? 'ok' : 'no'}" title="${fmt(x.pts)}">${f >= 0.8 ? '✓' : f >= 0.5 ? '≈' : '✕'}</i>`; }
      else h += `<i class="${x.pts ? 'ok' : 'no'}">${x.pts ? '✓' : '✕'}</i>`;
    } else h += i === num - 1 && !(G.cur && G.cur.done) ? `<i class="cur">${i + 1}</i>` : '<i></i>';
  }
  return `<div class="tzq-pips" role="img" aria-label="${G.kind === 'where' ? 'Passage' : 'Ayah'} ${num} of ${K.n}"><span class="tzq-pipr">${h}</span><span class="tzq-note">${G.kind === 'where' ? 'Passage' : 'Ayah'} ${num} of ${K.n}</span></div>`;
}
// pz17: the number badge turns into a tick or a cross once answered
function optBadge(c, o, i, right) { return `<kbd class="tzq-k">${!c.done ? i + 1 : o === right ? '✓' : i === c.pick ? '✕' : i + 1}</kbd>`; }
function draw() {
  const root = $('tzqGame'); if (!root || !G) return;
  if (G.comp) { CP.draw(G, root); return; }
  const K = KINDS[G.kind];
  const ae = document.activeElement, typing = ae && ae.id === 'tzqAyah';
  const caret = typing ? ae.selectionStart : null;
  const scoreTxt = `${fmt(G.score)}<small> / ${fmt(ROUND_MAX)}</small>`;
  const num = Math.min(G.n + (G.cur && !G.cur.done ? 1 : 0), K.n) || 1;
  let body;
  if (G.done) body = summaryHtml();
  else if (G.busy && !G.cur) body = '<div class="tzq-wait">Finding a passage…</div>';
  else if (!G.cur || G.cur.error) body = `<div class="tzq-wait">The Quran text could not be loaded. Check the connection and try again.<div class="tzq-acts"><button class="tzq-btn tzq-pri" data-a="retry">Try again</button></div></div>`;
  else body = G.kind === 'where' ? whereHtml() : G.kind === 'flow' ? flowHtml() : G.kind === 'ends' ? endsHtml() : twinsHtml();
  root.className = 'tzq-game open tzq-c-' + G.kind;   // pz17: the round wears its puzzle's colour
  const run = CHOICE.has(G.kind) && !G.done ? `<span class="tzq-pill tzq-run" title="Right in a row"><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3 0-3-1-5 1-8z" fill="#ff8a3d"/></svg>Run ${G.streak}</span>` : '';
  root.innerHTML = `<div class="tzq-top tzq-gtop"><div class="tzq-topin"><b class="tzq-gchip">${K.name}</b>${G.kind === 'where' ? `<span class="tzq-pill tzq-wd">${G.mode === 'ayah' ? 'Surah &amp; ayah' : 'By page'}</span>` : ''}<span class="tzq-pill tzq-por">${E(G.range.label || '')}</span><span class="tzq-sp"></span>
      ${run}<span class="tzq-gscore" aria-label="Score">${scoreTxt}</span>
      ${sndBtn('tzq-x')}<button class="tzq-x" data-a="close" aria-label="Close">✕</button></div></div>
    <div class="tzq-frame">${G.done ? '' : pipsHtml(num)}<div class="tzq-body${G.busy ? ' busy' : ''}">${body}</div></div>`;
  if (typing) { const q = $('tzqAyah'); if (q) { q.focus(); try { q.setSelectionRange(caret, caret); } catch (e) { /* number inputs */ } } }
  else if (G.kind === 'where' && G.cur && G.cur.gs && !G.cur.ga && !G.cur.done && (G.cur.asked || !(window.matchMedia && matchMedia('(hover:none)').matches))) {   // pz23: on a phone, the keyboard comes up only after a tap
    const q = $('tzqAyah'); if (q) q.focus(); }
}
function onGameInput(e) {
  if (e.target.id !== 'tzqAyah' || !G || !G.cur) return;
  const n = parseInt(e.target.value, 10); G.cur.ga = Number.isFinite(n) ? n : null;
  // pz23: only what the number changes. Drawing the box again sent the caret to its start, so 12 became 21.
  if (whereReady(G.cur)) verse(absVerse(G.cur.gs, G.cur.ga), true).catch(() => null);   // pz25: its page, for the check
  const root = $('tzqGame'), ok = whereReady(G.cur), b = root.querySelector('[data-a="check"]'), st = root.querySelector('.tzq-step');
  if (b) b.disabled = !ok;
  if (st) st.textContent = ok ? 'Check your guess' : askAyah(G.cur);
}
function onGameClick(e) {
  const b = e.target.closest('button'); if (!b || !G) return;
  const c = G.cur, a = b.dataset.a;
  if (a === 'snd') { flipSound(draw); const f = document.querySelector('#tzqGame [data-a="snd"]'); if (f) f.focus({ preventScroll: true }); return; }
  if (G.comp && CP.click(G, a, b)) return;
  if (a === 'close') { close(); return; }
  if (a === 'retry') { next(); return; }
  if (a === 'again') { start(G.kind, G.range); return; }
  if (a === 'mshare') { shareMs(b.dataset.ms, b); return; }
  if (a === 'pshare') { sharePerfect(b); return; }
  if (a === 'mclose') { G.msSeen = true; draw(); const f = document.querySelector('#tzqGame [data-a="again"]'); if (f) f.focus({ preventScroll: true }); return; }
  if (a === 'portion') { const k = G.kind, r = G.range; close(); pickPortion(r, (x) => { if (x) { setPortion(x); redrawHome(); start(k, x); } }, { title: 'Play which part?', key: 'puzzles' }); return; }
  if (a === 'done') { close(); return; }
  if (a === 'menu') { close(); if (!homeOn) home(); return; }
  if (a === 'next') { next(); return; }
  if (a === 'open' && c) { const v = c.v || c.answer; pauseGame(); if (cfg.goVerse) cfg.goVerse(v.s, v.a); return; }   // pz23
  if (a === 'ayahmode') { prefs.mode = 'ayah'; savePrefs(); start('where', G.range); return; }
  if (!c || c.done) return;
  if (a === 'check') { checkWhere(); return; }
  if (a === 'hint') { c.hint = true; draw(); return; }
  const key = e.detail === 0;   // pz23: chosen with the keyboard, so the focus goes on to the next step
  const step = (q) => { draw(); if (key) { const f = document.querySelector('#tzqGame ' + q); if (f) f.focus({ preventScroll: true }); } };
  if (a === 'rejuz') { c.gj = c.gp = c.gs = c.ga = null; step('[data-gj]'); return; }
  if (a === 'resurah') { c.gs = c.ga = null; step('[data-gs]'); return; }
  if (b.dataset.gj || b.dataset.gp || b.dataset.gs) sfx('tap');
  if (b.dataset.gj) { c.gj = +b.dataset.gj; c.gp = c.gs = c.ga = null; step('[data-gp]:not([disabled]),#tzqGame [data-gs]'); return; }
  if (b.dataset.gp) { c.gp = +b.dataset.gp; step('[data-a="check"]'); return; }
  if (b.dataset.gs) { c.gs = +b.dataset.gs; c.ga = null; c.asked = true; draw(); return; }
  if (b.dataset.o != null) { pickFlow(+b.dataset.o); return; }
}
function gameKey(e) {
  if (!isOpen() || !G) return false;
  const t = e.target, inAyah = t && t.id === 'tzqAyah', c = G.cur;
  if (G.done && popOn()) {   // pz12: the pop-up first
    if (e.key === 'Escape' || e.key === 'Enter' || (e.key === ' ' && !(t && t.closest && t.closest('button')))) {
      if (e.key === 'Enter' && t && t.closest && t.closest('[data-a="mshare"],[data-a="pshare"]')) return false;
      G.msSeen = true; draw(); const f = document.querySelector('#tzqGame [data-a="again"]'); if (f) f.focus({ preventScroll: true }); return true;
    }
    return false;
  }
  if (G.comp) return CP.key(G, e);
  if (e.key === 'Escape') { close(); return true; }
  if (G.done) { if (e.key === 'Enter' || e.key === ' ') { if (t && t.closest && t.closest('button') && !t.closest('[data-a="again"]')) return false; start(G.kind, G.range); return true; } return false; }
  if (!c || G.busy) return e.key === ' ';
  if (c.done) {
    if ((e.key === ' ' && !inAyah) || e.key === 'Enter' || e.key === 'ArrowRight') { next(); return true; }
    return false;
  }
  if (CHOICE.has(G.kind)) {
    if (/^[1-4]$/.test(e.key)) { pickFlow(+e.key - 1); return true; }
    return false;
  }
  if ((e.key === ' ' && !inAyah) || e.key === 'Enter') {
    if (t && t.closest && t.closest('button') && e.key !== 'Enter' && !t.closest('[data-a="check"]')) return false;
    checkWhere(); return true;
  }
  if ((e.key === 'h' || e.key === 'H') && !inAyah && c.v && G.geo.surahs.size > 1) { c.hint = true; draw(); return true; }
  return false;
}

/* the round ─────────────────────────────────────────────────────────────── */
// pz7: rounds of Catch the Flow / Twin Twisters saved out of 10 are shown on the 25,000 scale
function rescale(x) {
  if (!CHOICE.has(x.kind) || x.max !== 10) return x;
  let run = 0, cur = 0;
  if (Array.isArray(x.items)) x.items.forEach((i) => { if (i.pts) { cur++; run = Math.max(run, cur); } else cur = 0; });
  else run = x.score >= 10 ? 10 : 0;
  return Object.assign({}, x, { right: x.score, run, score: choiceScore(x.score, run), max: ROUND_MAX });
}
function isWholeR(r) { return !!r && r.a === 1 && r.b === 6236 && !r.only; }
function logRaw(who) { const l = readJ(keyOf(K_LOG, who === undefined ? ME : who), []); return Array.isArray(l) ? l : []; }
function logAll() { return logRaw().filter(Boolean).map(rescale); }   // this person's rounds
function saveLog(l, who) {
  l.sort((x, y) => tOf(x) - tOf(y));
  while (l.length > LOG_MAX) l.shift();
  for (let i = 0; i < l.length - ITEMS_KEEP; i++) if (l[i].items) delete l[i].items;
  localStorage.setItem(keyOf(K_LOG, who === undefined ? ME : who), JSON.stringify(l));
}
const newId = () => ((window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'r' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10));
function save() {
  if (!G || G.saved || !G.items.length) return;
  G.saved = true;
  const K = KINDS[G.kind];   // of the last question, in a competitive round
  const who = G.who;   // pz23: who started it (a paused round can outlast a sign-out)
  const r = G.range, whole = isWholeR(r), C = G.comp ? CP.entry(G) : null;
  // v:2 (pz3): whole = played over the whole Quran, the only rounds that can be compared between people later
  const entry = { v: 2, id: newId(), at: new Date().toISOString(), app: cfg.app, who, kind: G.kind, mode: G.mode, label: r.label || '', whole,
    n: G.items.length, score: G.score, max: ROUND_MAX, right: CHOICE.has(G.kind) ? (G.right || 0) : undefined, run: CHOICE.has(G.kind) ? G.best : undefined, full: G.items.length >= K.n, items: G.items };
  if (C) Object.assign(entry, C);   // pz27
  try { saveLog(logRaw(G.pk).concat(entry), G.pk); } catch (e) { /* storage full */ }
  report(entry, G.pk);
}
/* pz22: tell Tehfiz a round was played (pz25: and how long each answer took). Best effort: a puzzle never waits for it
   or shows an error over it. A round is sent with a token only while the person
   who played it is still the one signed in; otherwise it goes without one and is
   only counted. */
const QUEUE_MAX = 200, SEND_MAX = 20;
const queue = () => { try { const q = JSON.parse(localStorage.getItem(K_QUEUE) || '[]'); return Array.isArray(q) ? q : []; } catch (e) { return []; } };
const setQueue = (q) => { try { if (q.length) localStorage.setItem(K_QUEUE, JSON.stringify(q.slice(-QUEUE_MAX))); else localStorage.removeItem(K_QUEUE); } catch (e) { /* storage full */ } };
const wire = (x) => ({ id: x.id, at: tOf(x), kind: x.kind, mode: x.mode, whole: !!x.whole, full: !!x.full, n: x.n, score: Math.round(x.score), right: x.right, run: x.run, label: x.label || undefined });
function report(x, pk) {
  let p = player(); if (p && p.key !== pk) p = null;   // pz23: only for the person who started it
  setQueue(queue().concat({ app: cfg.app, key: p && p.token ? p.key : null,
    r: { ...wire(x),
      times: (x.items || []).filter((i) => i.ms != null).map((i) => (i.k ? [i.ms, i.ok ? 1 : 0, i.k] : [i.ms, x.kind === 'where' ? (i.pts >= 4000 ? 1 : 0) : i.pts ? 1 : 0])) } }));   // pz25: [ms, right or close]
  flush();
}
function call(token, body, q, path) {
  let base = null;
  try { ['tehfiz_account_api', 'tehfiz_claim_api', 'tehfiz_sync_api'].forEach((k) => { if (base === null) base = localStorage.getItem(k); }); } catch (e) { /* */ }
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  return fetch((base || '').replace(/\/+$/, '') + (path || '/api/puzzles/rounds') + (q || ''), body ? { method: 'POST', headers, keepalive: true, body: JSON.stringify(body) } : { headers });
}
function marked(who, ids) {
  if (!Array.isArray(ids) || !ids.length) return;
  const s = new Set(ids), l = logRaw(who); let n = 0;
  l.forEach((x) => { if (x && s.has(x.id) && !x.up) { x.up = 1; n++; } });
  if (n) try { saveLog(l, who); } catch (e) { /* full */ }
}
/* pz26: the rounds this person played on other devices, and, once, those this device kept from before.
   A round Tehfiz already has under an id this device never wrote down (sent before pz26) is known by the
   moment it was played. */
let syncing = false, syncedAt = 0;
async function syncRounds(force) {
  settle();
  const p = player();
  if (!p || !p.token || syncing || location.protocol === 'file:' || navigator.onLine === false || (!force && Date.now() - syncedAt < 60000)) return;
  syncing = true;
  try {
    const K = keyOf(K_SYNC, p.key); let news = false;
    for (let page = 0; page < 10; page++) {
      const had = readJ(K, {}), after = (had.v === SYNC_V && had.after) || 0, res = await call(p.token, null, '?after=' + after);
      if (!res.ok) return;
      const d = await res.json(), l = logRaw(p.key), ids = new Map(), at = new Map();
      l.forEach((x) => { if (x) { if (x.id) ids.set(x.id, x); at.set(tOf(x) + x.kind, x); } });
      let n = 0;
      (d.rounds || []).forEach((y) => {
        const x = ids.get(y.id) || at.get(y.at + y.kind);
        if (x) { if (!x.up || x.id !== y.id) { x.up = 1; x.id = y.id; n++; } return; }
        if (!KINDS[y.kind] && !COMP[y.kind]) return;
        const z = { v: 2, id: y.id, up: 1, at: new Date(y.at).toISOString(), app: y.app, who: null, kind: y.kind, mode: y.mode, label: y.label || '', whole: !!y.whole,
          n: y.n, score: y.score, max: COMP[y.kind] ? 0 : ROUND_MAX, right: y.right_n == null ? undefined : y.right_n, run: y.run == null ? undefined : y.run, full: !!y.finished };
        l.push(z); ids.set(z.id, z); n++; news = true;
      });
      if (n) saveLog(l, p.key);
      localStorage.setItem(K, JSON.stringify({ after: d.next, v: SYNC_V }));
      if (!d.more) break;
    }
    syncedAt = Date.now();
    const waiting = new Set(queue().map((x) => x && x.r && x.r.id));
    const l = logRaw(p.key); let named = false;
    l.forEach((x) => { if (x && !x.up && !x.id) { x.id = newId(); named = true; } });
    if (named) saveLog(l, p.key);
    const old = l.filter((x) => x && !x.up && !waiting.has(x.id) && (KINDS[x.kind] || COMP[x.kind]) && x.n > 0).map(rescale);
    for (let i = 0; i < old.length; i += 50) {
      const res = await call(p.token, { app: cfg.app, old: true, rounds: old.slice(i, i + 50).map(wire) });
      if (!res.ok) break;
      const d = await res.json(); marked(p.key, d.ids);
      if (!(d.ids || []).length) break;                          // enough for today: the rest tomorrow
    }
    if (news && ME === p.key && (!G || G.done)) redrawHome();
  } catch (e) { /* offline or full: next time */ } finally { syncing = false; }
}
/* pz26: the range, milestones and perfect rounds, through TehfizCloud (tehfiz-cloud.js). Started when Puzzles is
   first opened, so an app that is not used for Puzzles asks nothing. */
let cloudOn = false;
function follow() {
  syncRounds();
  if (cloudOn || !window.TehfizCloud) return;
  cloudOn = true;
  TehfizCloud.start({
    who: () => { const p = player(); return p && p.token ? { id: p.key, token: p.token } : null; },
    keys: [{ k: 'puzzle_prefs', own: true, map: true,
      get: () => { settle(); return ME ? localStorage.getItem(keyOf(K_PREF, ME)) : undefined; },
      set: (v) => { localStorage.setItem(keyOf(K_PREF, ME), v || '{}'); prefs = readPrefs(ME); if (!G || G.done) { homeR = savedPortion(); redrawHome(); } },
      pick: (e, a, b, changed) => (e === 'ms' ? joinMs(a, b) : e === 'ach' ? joinAch(a, b) : changed ? a : b) },
    { k: 'puzzle_comp_ms', own: true, map: true,
      get: () => { settle(); return ME ? localStorage.getItem(keyOf(K_CMS, ME)) : undefined; },
      set: (v) => { localStorage.setItem(keyOf(K_CMS, ME), v || '{}'); if (!G || G.done) redrawHome(); },
      pick: (e, a, b) => (!a || (b && b < a) ? b : a) }].concat(cfg.cloudKeys || []),
    applied: cfg.cloudApplied || null,
  });
}
let sending = false;
async function flush() {
  if (sending || location.protocol === 'file:' || navigator.onLine === false) return;
  sending = true;
  try {
    for (;;) {
      const q = queue().filter((x) => x && x.r && x.app === cfg.app);
      if (!q.length) break;
      const p = player(), mine = (x) => !!(p && p.token && x.key && x.key === p.key), named = mine(q[0]);
      const part = q.filter((x) => mine(x) === named).slice(0, SEND_MAX), ids = new Set(part.map((x) => x.r.id));
      const res = await call(named ? p.token : null, { app: cfg.app, rounds: part.map((x) => x.r) });
      if (res.status >= 500 || res.status === 429) break;        // try again later
      if (named && res.ok) { const d = await res.json().catch(() => ({})); marked(p.key, d.ids); }   // pz26
      setQueue(queue().filter((x) => !(x && x.r && ids.has(x.r.id))));   // taken, or never will be
    }
  } catch (e) { /* offline: they wait */ }
  sending = false;
}
// pz10 (Emad): scores are kept for every range; whole-Quran rounds are kept apart, as the only ones that
// will count when competing with other students. Bests are per kind of range: whole Quran, or any other.
const isCh = (x) => !!COMP[x.kind] && x.label === 'Challenge';   // pz27: played on questions that could be known, so never a best
function bestOf(kind, mode, whole) {
  let b = null;
  logAll().forEach((x) => { if (x.kind === kind && x.full && (kind !== 'where' || (x.mode || 'page') === (mode || 'page')) && (whole == null || !!x.whole === !!whole) && (b == null || x.score > b) && !isCh(x)) b = x.score; });
  return b;
}
function saveNew() {   // the round goes in the log; G.newMs: the milestones it reached
  const earned = () => side(G.comp).ms.filter((m) => m[2]), before = new Set(earned().map((m) => m[1]));
  save();
  const now = earned();
  G.newMs = now.filter((m) => !before.has(m[1]));
  keepMs(side(G.comp), now.map((m) => m[1]));
}
function summary() {
  G.whole = isWholeR(G.range);
  const prev = bestOf(G.kind, G.mode, G.whole);
  const was = (achAll()[G.kind] || { n: 0 }).n;   // pz19: the count before this round is in the log
  saveNew();
  G.done = true; G.prevBest = prev; G.cur = null;
  G.perfect = G.items.length >= KINDS[G.kind].n && G.score >= ROUND_MAX;
  if (G.perfect) {   // pz19: an achievement, counted every time
    const a = achAll(), o = a[G.kind] || (a[G.kind] = { n: 0, last: null });
    o.n = was + 1; o.last = dayKey(Date.now()); G.achN = o.n; savePrefs();
  }
  draw();
  sfx('count', { delay: 0.1 }); if (G.newMs.length || G.perfect || (prev != null && G.score > prev)) sfx('best', { delay: 1.5 });
  if (G.newMs.length || G.perfect || (prev != null && G.score > prev)) confetti(G.newMs.length || G.perfect ? 90 : 40);
  const f = document.querySelector('#tzqGame ' + (popOn() ? '[data-a="pshare"],#tzqGame [data-a="mshare"]' : '[data-a="again"]')); if (f) f.focus({ preventScroll: true });
  const root = $('tzqGame'); if (root) root.scrollTop = 0;   // the celebration and the score first
}
// pz8: a burst of confetti over the round's end (none when the device asks for less motion)
function confetti(n, on) {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = on || $('tzqGame'); if (!root) return;
  const box = document.createElement('div'); box.className = 'tzq-confetti'; box.setAttribute('aria-hidden', 'true');
  const C = ['#2f6fb0', '#187a62', '#8a3d74', '#e0a526', '#ff8a3d', '#e8e9ea'];   // pz17: the puzzle colours
  let h = '';
  for (let i = 0; i < n; i++) {
    const x = Math.random() * 100, d = 1.6 + Math.random() * 1.6, dl = Math.random() * 0.5, r = Math.round(Math.random() * 720 - 360), dx = Math.round(Math.random() * 160 - 80);
    h += `<i style="left:${x.toFixed(1)}%;background:${C[i % C.length]};animation-duration:${d.toFixed(2)}s;animation-delay:${dl.toFixed(2)}s;--r:${r}deg;--dx:${dx}px;${i % 3 ? '' : 'border-radius:50%;'}"></i>`;
  }
  box.innerHTML = h; root.appendChild(box);
  setTimeout(() => box.remove(), 4000);
}
/* pz28 (Emad): the pop-up shows the very picture that Share gives, not an icon for it. picHtml leaves a frame,
   and fillPics draws the pictures into the frames on the screen (once each: pics keeps them). */
const pics = new Map();
function picHtml(c) {   // c: {o, file, text}, as msCard and perfectCard make it
  if (!c) return '';
  const k = JSON.stringify(c.o); if (!pics.has(k)) pics.set(k, { o: c.o, url: null });
  setTimeout(fillPics, 0);
  const t = E(c.o.title + '. ' + (c.o.line || ''));
  return pics.get(k).url ? `<img class="tzq-pic" src="${pics.get(k).url}" alt="${t}">` : `<span class="tzq-pic" role="img" aria-label="${t}" data-pic="${E(k)}"></span>`;
}
async function fillPics() {
  for (const el of document.querySelectorAll('[data-pic]')) {
    const p = pics.get(el.dataset.pic); if (!p || p.busy) continue;
    p.busy = true;
    try { await cardFonts(); const b = await cardBlob(p.o); if (b) p.url = URL.createObjectURL(b); } catch (e) { /* the name is shown instead */ }
    p.busy = false;
    document.querySelectorAll('[data-pic]').forEach((f) => {   // the round may have been drawn again meanwhile
      if (f.dataset.pic !== el.dataset.pic) return;
      if (!p.url) { f.textContent = p.o.title; return; }
      const i = new Image(); i.className = 'tzq-pic'; i.alt = f.getAttribute('aria-label'); i.src = p.url; f.replaceWith(i);
    });
  }
}
const msHead = (n, comp) => (n === 1 ? (comp ? 'Competitive milestone' : 'Milestone') + ' reached!' : n + (comp ? ' competitive' : '') + ' milestones reached!');
/* pz33 (Emad): a leaderboard badge pops up like a milestone does. One pop-up at a time: milestones of the round that
   are still up when the server says a badge was won move into this one. cards: {o, file, text}, as msCard makes them. */
let bpop = null;
const popRoom = () => !(bpop || first || sheet || sharing || pickOpen()) && (isOpen() ? !!(G && G.comp && G.done) : homeOn);
function badgePop(cards) {
  const secs = [[cards.length === 1 ? 'You won a leaderboard badge!' : 'You won ' + cards.length + ' leaderboard badges!', cards]];
  if (isOpen() && popOn()) { secs.push([msHead(G.newMs.length, G.comp), G.newMs.map((m) => msCard(m[1]))]); G.msSeen = true; draw(); }
  const all = secs.flatMap((s) => s[1]), one = all.length === 1 ? ' one' : '', back = document.activeElement;
  const el = document.createElement('div'); el.className = 'tzq-mpop tzq-bpop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', secs[0][0]);
  el.innerHTML = `<div class="tzq-cele">${secs.map(([h, l], i) => `<div class="tzq-celeh${i ? ' tzq-celeh2' : ''}">${h}</div><div class="tzq-celeb${one}">${l.map((c) => `<span class="tzq-bigbadge tzq-mk-comp">${picHtml(c)}<button class="tzq-btn tzq-pri tzq-sm" data-i="${all.indexOf(c)}">Share</button></span>`).join('')}</div>`).join('')}
    <div class="tzq-acts tzq-cacts"><button class="tzq-btn" data-x="1">Continue <kbd>↵</kbd></button></div></div>`;
  el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) closeBadgePop(); else shareIt(all[+b.dataset.i], b); });
  document.body.appendChild(el); bpop = { el, back };
  el.querySelector('button').focus({ preventScroll: true });
  sfx('best'); confetti(70, el);
}
function closeBadgePop() {
  if (!bpop) return; const { el, back } = bpop; bpop = null; el.remove();
  const f = back && back.isConnected && back !== document.body ? back : document.querySelector(isOpen() ? '#tzqGame [data-a="again"]' : '#tzqHome .tzq-gplay'); if (f) f.focus({ preventScroll: true });
}
function badgeKey(e) {
  const on = e.target && e.target.closest && e.target.closest('.tzq-bpop button');
  if (e.key === 'Tab') {   // the focus stays in the pop-up
    const l = [...bpop.el.querySelectorAll('button')], i = l.indexOf(on); l[(i + (e.shiftKey ? l.length - (i < 0 ? 0 : 1) : 1)) % l.length].focus(); e.preventDefault();
  } else if (e.key === 'Escape' || ((e.key === 'Enter' || e.key === ' ') && !on)) { closeBadgePop(); e.preventDefault(); }
  if (e.key.length === 1 || e.key === 'Escape' || e.key === 'Enter' || e.key === 'Tab') e.stopImmediatePropagation();
}
function celeHtml() {
  // pz12 (Emad): new milestones and perfect rounds (every time) pop up over the round's end, each with Share
  const ms = G.newMs || [], one = ms.length + (G.perfect ? 1 : 0) === 1 ? ' one' : '';
  return popOn() ? `<div class="tzq-mpop" role="dialog" aria-modal="true" aria-label="${G.perfect ? 'Achievement: perfect round' : 'Milestone reached'}"><div class="tzq-cele">
      ${G.perfect ? `<div class="tzq-celek">Achievement${(G.achN || 1) > 1 ? ' · ' + ordinal(G.achN) + ' time' : ''}</div><div class="tzq-celeh">${(G.achN || 1) > 1 ? 'Another perfect round!' : 'Perfect round!'}</div><div class="tzq-celeb${one}"><span class="tzq-bigbadge">${picHtml(perfectCard())}<button class="tzq-btn tzq-pri" data-a="pshare">Share</button></span></div>` : ''}
      ${ms.length ? `<div class="tzq-celeh${G.perfect ? ' tzq-celeh2' : ''}">${msHead(ms.length, G.comp)}</div>
      <div class="tzq-celeb${one}">${ms.map(([, n]) => `<span class="tzq-bigbadge tzq-mk-${msKind(n)}">${picHtml(msCard(n))}<button class="tzq-btn tzq-pri tzq-sm" data-a="mshare" data-ms="${E(n)}">Share</button></span>`).join('')}</div>` : ''}
      <div class="tzq-acts tzq-cacts"><button class="tzq-btn" data-a="mclose">Continue <kbd>↵</kbd></button></div></div></div>`
    : G.perfect ? `<div class="tzq-acts tzq-cacts2"><b>Achievement: ${(G.achN || 1) > 1 ? 'another perfect round' : 'perfect round'}!</b><button class="tzq-btn tzq-pri tzq-sm" data-a="pshare">Share</button></div>` : '';
}
function summaryHtml() {
  const K = KINDS[G.kind], max = ROUND_MAX;
  const best = G.prevBest == null || G.score > G.prevBest;
  const rows = G.items.map((x, i) => G.kind === 'where'
    ? `<tr><td>${i + 1}</td><td>${E(sname(+x.ref.split(':')[0]))} ${x.ref} · p. ${x.page}</td><td>${E(x.guess)}${x.hint ? ' · hint' : ''}</td><td>${fmt(x.pts)}</td></tr>`
    : `<tr><td>${i + 1}</td><td>${G.kind !== 'flow' ? E(sname(+x.ref.split(':')[0])) + ' ' : 'after '}${x.ref}</td><td>${x.pts ? 'Right' : G.kind === 'ends' ? 'You picked the ending of ' + E(x.guess) : 'You picked ' + E(x.guess)}</td><td>${x.pts ? '✓' : '·'}</td></tr>`).join('');
  const cele = celeHtml();
  // pz17: the score in a ring that fills as it appears, and chips for what made it
  const R = 62, CIRC = 2 * Math.PI * R, frac = Math.max(0, Math.min(1, G.score / max));
  const chips = (CHOICE.has(G.kind) ? `<span class="tzq-schip">${G.right || 0} of ${K.n} right · +${fmt((G.right || 0) * PER_RIGHT)}</span><span class="tzq-schip tzq-schip2">Run of ${G.best} · +${fmt(G.best * PER_RUN)}</span>` : `<span class="tzq-schip">${G.items.filter((x) => x.pts >= 4000).length} of ${K.n} close</span>`) +
    (best && G.prevBest != null ? '<span class="tzq-schip tzq-schip3">New best</span>' : '');
  return `${cele}<div class="tzq-sumcard">
    <div class="tzq-step">${E(K.name)} · round done</div>
    <div class="tzq-ring"><svg viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="${R}" class="bg"/><circle cx="75" cy="75" r="${R}" class="fg" style="stroke-dasharray:${CIRC.toFixed(1)};--off:${(CIRC * (1 - frac)).toFixed(1)};--full:${CIRC.toFixed(1)}"/></svg><div><b>${fmt(G.score)}</b><small>of ${fmt(max)}</small></div></div>
    <div class="tzq-schips">${chips}</div>
    <div class="tzq-note">${G.whole ? '<b>Whole Quran round.</b> ' : ''}${best ? (G.prevBest == null ? (G.whole ? 'Your first full whole-Quran round here.' : 'Your first full round here.') : (G.whole ? 'A new whole-Quran best!' : 'A new best round!')) : 'Your best ' + (G.whole ? 'whole-Quran round' : 'round on a chosen range') + ' so far: ' + fmt(G.prevBest) + '.'}</div>
    <table class="tzq-tbl">${rows}</table>
    <div class="tzq-acts"><button class="tzq-btn" data-a="portion">Change portion</button><button class="tzq-btn" data-a="menu">Puzzles home</button><span class="tzq-sp"></span><button class="tzq-btn" data-a="done">Done</button><button class="tzq-btn tzq-pri" data-a="again">Play again <kbd>↵</kbd></button></div>
  </div>`;
}

/* ── pz3: the Puzzles home (Q) ───────────────────────────────────────────────
   Later (Emad, 15 Dec, not built): a standalone Puzzles page for people who
   are not students, where this home is the start page, with a way to sign up
   as a student once adult accounts exist; and competing with other students
   over whole-Quran rounds only. Keep this module free of viewer-only globals.
   Warmer and lighter than Practice. The portion (its own, remembered), the
   day streak (a day with at least one full round; one missed day a week is
   forgiven, two in a row end it), the three games with best, last, rounds
   and a small chart of recent rounds, milestones, and the recent rounds. All
   from this person's puzzle log. Rounds keep whole (played over the whole
   Quran) and mode, so that rounds can later be compared between students. */
const pad2 = (n) => (n < 10 ? '0' : '') + n;
const dayStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
const weekStart = (t) => { const d = new Date(dayStart(t)); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
const tOf = (x) => (typeof x.at === 'number' ? x.at : Date.parse(x.at) || 0);
function fmtWhen(t) {
  const d = new Date(t), now = Date.now(), hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  if (dayStart(t) === dayStart(now)) return 'Today ' + hm;
  if (dayStart(t) === dayStart(addDays(now, -1))) return 'Yesterday ' + hm;
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}
// streak: walk the days from the first round to today. today not played yet does not break it.
function streaks(L) {
  const played = new Set(L.filter((x) => x.full).map((x) => dayKey(tOf(x))));
  const res = { cur: 0, best: 0, rest: new Set(), todayDone: played.has(dayKey(Date.now())) };
  if (!played.size) return res;
  const first = Math.min(...L.filter((x) => x.full).map(tOf));
  const today = dayStart(Date.now());
  let cur = 0, usedWk = null, prevPlayed = false, rest = new Set();
  for (let t = dayStart(first); t <= today; t = addDays(t, 1)) {
    const k = dayKey(t);
    if (played.has(k)) { cur++; prevPlayed = true; }
    else if (t === today) { /* still to play */ }
    else if (prevPlayed && cur && usedWk !== weekStart(t)) { usedWk = weekStart(t); rest.add(k); prevPlayed = false; }   // the week's rest day
    else { cur = 0; usedWk = null; rest = new Set(); prevPlayed = false; }
    if (cur > res.best) res.best = cur;
  }
  res.cur = cur; res.rest = rest;
  return res;
}
function rounds(L, kind, mode) { return L.filter((x) => x.kind === kind && x.full && (kind !== 'where' || (x.mode || 'page') === mode)); }
function spark(rs, max) {
  const last = rs.slice(-14);
  if (!last.length) return '<div class="tzq-spark tzq-empty">No rounds yet</div>';
  const best = Math.max(...last.map((x) => x.score));
  return `<div class="tzq-spark" role="img" aria-label="Last ${last.length} rounds">${last.map((x) => `<i class="${x.score === best ? 'best' : ''}" style="height:${Math.max(4, Math.round(x.score / max * 100))}%" title="${E(fmtWhen(tOf(x)) + ': ' + fmt(x.score) + ' / ' + fmt(max))}"></i>`).join('')}</div>`;
}
/* pz30 (Emad): casual and competitive milestones are apart, in what counts for them, where they are kept
   (prefs.ms; K_CMS, a row of its own on the server) and how they look. side(comp): one of the two, with its
   own rounds and streak. A milestone: [icon, name, reached, what to do, have, need]. */
function side(comp) {
  const L = logAll().filter((x) => !!COMP[x.kind] === !!comp), s = { comp: !!comp, L, st: streaks(L), full: L.filter((x) => x.full), got: (comp ? readCms() : prefs.ms) || {} };
  s.ms = (comp ? compMs(s) : casualMs(s)).map((m) => { m[2] = m[2] || !!s.got[m[1]]; return m; });   // pz8: once earned, kept (older rounds lose their answers after 200)
  return s;
}
const readCms = () => readJ(keyOf(K_CMS, ME), {});
function keepMs(s, names) {   // the day each was reached
  const o = Object.assign({}, s.got); names.forEach((n) => { if (!o[n]) o[n] = new Date().toISOString().slice(0, 10); });
  if (!s.comp) { prefs.ms = o; savePrefs(); return; }
  try { localStorage.setItem(keyOf(K_CMS, ME), JSON.stringify(o)); } catch (e) { /* private mode */ }
}
function casualMs({ L, st, full }) {
  const exact = L.some((x) => x.kind === 'where' && (x.items || []).some((i) => i.pts === MAXP && !i.hint));
  const twins = L.filter((x) => x.kind === 'twins').reduce((t, x) => t + (+x.right || 0), 0), n = full.length;
  return [
    ['✓', 'First round', n > 0, 'Finish any casual round.', n, 1],
    ['3', '3-day streak', st.best >= 3, 'Play a full casual round on 3 days in a row.', st.cur, 3],
    ['★', 'Spot on: exact place', exact, 'In Spot the Spot, find a passage exactly, with no hint.'],
    ['7', '7-day streak', st.best >= 7, 'Keep your casual streak going for a week.', st.cur, 7],
    ['⇄', '10 twins told apart', twins >= 10, 'Pick the right wording 10 times in Twin Twisters.'],
    ['30', '30-day streak', st.best >= 30, 'Keep your casual streak going for 30 days.', st.cur, 30],
    ['50', '50 rounds', n >= 50, 'Finish 50 casual rounds.', n, 50],
    ['100', '100 rounds', n >= 100, 'Finish 100 casual rounds.', n, 100],
  ];
}
function compMs({ full }) {   // a challenge counts as a round, but not for a score, run or level: its questions may be known
  const own = full.filter((x) => !isCh(x)), n = full.length, top = (f, k) => own.reduce((m, x) => (!k || x.kind === k ? Math.max(m, +x[f] || 0) : m), 0);
  const run = top('run'), blitz = top('score', 'blitz'), arc = top('right', 'arcade');
  const at = (icon, name, have, need, what) => [icon, name, have >= need, what, have, need];
  return [
    at('✓', 'First competitive round', n, 1, 'Finish a round of Blitz or Arcade.'),
    at('10', 'Run of 10', run, 10, 'Get 10 right in a row in one round.'),
    at('10k', 'Blitz: 10,000 points', blitz, 10000, 'Score 10,000 in a round of Blitz.'),
    at('L3', 'Arcade: level 3', arc, 16, 'Get 16 right in a round of Arcade.'),
    at('20', 'Run of 20', run, 20, 'Get 20 right in a row in one round.'),
    at('20k', 'Blitz: 20,000 points', blitz, 20000, 'Score 20,000 in a round of Blitz.'),
    at('L5', 'Arcade: level 5', arc, 32, 'Get 32 right in a round of Arcade.'),
    at('25', '25 competitive rounds', n, 25, 'Finish 25 rounds of Blitz or Arcade.'),
    at('100', '100 competitive rounds', n, 100, 'Finish 100 rounds of Blitz or Arcade.'),
  ];
}
// pz18: one round as a row (home list and the rounds page)
function roundRow(x, when) {
  const max = COMP[x.kind] ? 0 : x.max || ROUND_MAX;
  return `<div class="tzq-rrow tzq-c-${E(x.kind)}${x.full ? '' : ' part'}"><span class="tzq-rwhen">${E(when)}</span>
    <span class="tzq-rname"><i></i><b>${E(kindName(x.kind))}</b>${x.kind === 'where' ? ' <small>' + (x.mode === 'ayah' ? 'surah &amp; ayah' : 'by page') + '</small>' : ''}${x.full ? '' : ' <small class="tzq-unf">unfinished</small>'}<span class="tzq-rpor">${isCh(x) ? '<span class="tzq-wq">Challenge</span>' : x.whole ? '<span class="tzq-wq">Whole Quran</span>' : E(x.label || '')}</span></span>
    <span class="tzq-rsc"><b>${fmt(x.score)}</b>${max ? `<span class="tzq-rbar"><i style="width:${Math.min(100, x.score / max * 100).toFixed(1)}%"></i></span>` : `<small class="tzq-rn">${x.right || 0} right</small>`}</span></div>`;
}
// pz18: the rounds page: every round kept, by day
const signed = () => { const p = player(); return !!(p && p.token); };
let rdPage = false, rdKind = 'all', rdDays = 14;
function rdPageHtml() {
  const L = logAll().filter((x) => rdKind === 'all' || x.kind === rdKind).slice().reverse();
  const days = []; let cur = null;
  L.forEach((x) => { const k = dayKey(tOf(x)); if (!cur || cur.k !== k) { cur = { k, t: tOf(x), rs: [] }; days.push(cur); } cur.rs.push(x); });
  const today = dayStart(Date.now());
  const dayName = (t) => { const d = dayStart(t), n = Math.round((today - d) / 864e5); return (n === 0 ? 'Today' : n === 1 ? 'Yesterday' : new Date(t).toLocaleDateString('en-GB', { weekday: 'long' })) + ' · ' + new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }); };
  const hm = (t) => { const d = new Date(t); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
  const shown = days.slice(0, rdDays);
  const body = shown.map((d) => {
    const full = d.rs.filter((x) => x.full), best = full.length ? Math.max(...full.map((x) => x.score)) : null;
    return `<div class="tzq-hcard tzq-rday"><div class="tzq-grow"><h3>${E(dayName(d.t))}</h3><span class="tzq-sp"></span><span class="tzq-note">${full.length} full round${full.length === 1 ? '' : 's'}${d.rs.length > full.length ? ' · ' + (d.rs.length - full.length) + ' unfinished' : ''}${best != null ? ' · best ' + fmt(best) : ''}</span></div>
      <div class="tzq-rlist">${d.rs.map((x) => roundRow(x, hm(tOf(x)))).join('')}</div></div>`;
  }).join('');
  const chip = (k, n) => `<button class="tzq-rf${k === 'all' ? '' : ' tzq-c-' + k}" data-a="rdkind" data-k="${k}" aria-pressed="${rdKind === k}">${k === 'all' ? '' : '<i></i>'}${n}</button>`;
  const total = logAll().length;
  return `<div class="tzq-top tzq-htop"><div class="tzq-topin"><button class="tzq-btn tzq-sm tzq-dark" data-a="rdback">‹ Puzzles</button><b>All rounds</b><span class="tzq-note tzq-dk">${total} round${total === 1 ? '' : 's'}${signed() ? '' : ' in this browser'}</span><span class="tzq-sp"></span>${cfg.standalone ? '' : '<button class="tzq-x" data-a="hclose" aria-label="Close">✕</button>'}</div></div>
    <div class="tzq-frame tzq-hframe"><div class="tzq-rfilt" role="group" aria-label="Show">${chip('all', 'All puzzles')}${Object.keys(KINDS).concat(CP ? Object.keys(COMP) : []).map((k) => chip(k, kindName(k))).join('')}</div>
      ${body ? `<div class="tzq-rdays">${body}</div>` : '<p class="tzq-note">No rounds of this puzzle yet.</p>'}
      ${days.length > rdDays ? `<div class="tzq-acts" style="justify-content:center"><button class="tzq-btn" data-a="rdmore">Show earlier days (${days.length - rdDays} more)</button></div>` : days.length ? '<p class="tzq-note" style="text-align:center">' + (total < LOG_MAX ? 'That is every round.' : 'Those are the latest ' + fmt(LOG_MAX) + ' rounds.') + '</p>' : ''}</div>`;
}
function openRounds(on) { rdPage = on; if (on) { rdKind = 'all'; rdDays = 14; } redrawHome(); const h = $('tzqHome'); if (h) { h.scrollTop = 0; const f = h.querySelector(on ? '[data-a="rdback"]' : '[data-a="hrounds"]'); if (f) f.focus({ preventScroll: true }); } }
// pz17: each milestone is coloured by what it is for: a puzzle's own, streaks orange, the rest the theme's
function msKind(name) {
  if (/^Blitz/.test(name)) return 'blitz'; if (/^Arcade/.test(name)) return 'arcade'; if (/^Run of|competitive/.test(name)) return 'comp';   // pz30
  if (/streak/.test(name)) return 'streak';
  if (/Spot/.test(name)) return 'where';
  if (/twins/i.test(name)) return 'twins';
  if (/Flow/.test(name)) return 'flow';
  if (/Seal/.test(name)) return 'ends';
  return 'acc';
}
const MS_PAINT = { where: ['#2f6fb0', '#fff'], flow: ['#187a62', '#fff'], twins: ['#8a3d74', '#fff'], ends: ['#e0a526', '#17191c'], streak: ['#ff8a3d', '#17191c'], blitz: ['#c2461c', '#fff'], arcade: ['#4a43a8', '#fff'], comp: ['#16123f', '#fff'], acc: ['#17191c', '#fff'] };
function popOn() { return !!(G && G.done && !G.msSeen && ((G.newMs || []).length || G.perfect)); }
/* pz12: sharing. Not a screenshot of the page: a square card drawn for the purpose, so it looks the same
   from any screen and carries nothing private (no name). Phones get the share sheet; elsewhere the
   picture is downloaded. */
function cardBlob(o) {   // o: {kick, icon, title, line, foot, kind, comp}; pz17: look A
  if (o.comp) return compBlob(o);
  const W = 1080, c = document.createElement('canvas'); c.width = W; c.height = W;
  const x = c.getContext('2d'), F = (w, z) => `${w} ${z}px 'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',Roboto,'Amiri','Noto Naskh Arabic',sans-serif`;
  const [col, on] = MS_PAINT[o.kind] || MS_PAINT.acc;
  const rr = (X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
  x.fillStyle = '#f5f5f3'; x.fillRect(0, 0, W, W);
  x.fillStyle = '#17191c'; x.fillRect(0, 0, W, 150);   // the top bar, with the four puzzle colours as the logo
  logoCanvas(x, 80, 37, 76, rr);   // pz20: the Puzzles logo
  x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = '#f5f5f3'; x.font = F(700, 44); x.fillText('Tehfiz Puzzles', 190, 76);
  ['#2f6fb0', '#187a62', '#8a3d74', '#e0a526'].forEach((f, i) => { x.fillStyle = f; x.fillRect(i * W / 4, 150, W / 4, 12); });
  x.fillStyle = '#ffffff'; rr(80, 230, W - 160, W - 330, 40); x.fill(); x.strokeStyle = 'rgba(23,25,28,.12)'; x.lineWidth = 2; x.stroke();
  x.textAlign = 'center';
  x.fillStyle = col === '#e0a526' ? '#8a6410' : col === '#ff8a3d' ? '#b3541a' : col; x.font = F(700, 32); x.fillText(o.kick.split('').join(String.fromCharCode(8202)), W / 2, 320);
  x.beginPath(); x.arc(W / 2, 500, 128, 0, Math.PI * 2); x.fillStyle = col; x.fill();
  x.lineWidth = 14; x.strokeStyle = '#ffffff'; x.stroke(); x.beginPath(); x.arc(W / 2, 500, 146, 0, Math.PI * 2); x.lineWidth = 8; x.strokeStyle = col; x.stroke();
  x.fillStyle = on; x.font = F(700, o.icon.length > 2 ? 84 : 116); x.fillText(o.icon, W / 2, 506);
  x.fillStyle = '#17191c'; let z = 68; x.font = F(700, z); while (x.measureText(o.title).width > W - 240 && z > 40) { z -= 4; x.font = F(700, z); }
  x.fillText(o.title, W / 2, 735);
  x.fillStyle = '#3f444b'; x.font = F(400, 36); x.fillText(o.line || '', W / 2, 810, W - 240);
  x.fillStyle = '#626973'; x.font = F(400, 30); x.fillText(o.foot || '', W / 2, 880, W - 240);
  x.fillStyle = '#626973'; x.font = F(500, 30); x.fillText('tehfiz.com/puzzles', W / 2, 1020);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}
/* pz30: the competitive picture: the mode's colour (night when it is for both) under the stars, the icon in one of them. */
function compBlob(o) {
  const W = 1080, c = document.createElement('canvas'); c.width = W; c.height = W;
  const x = c.getContext('2d'), F = (w, z) => `${w} ${z}px 'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',Roboto,'Amiri','Noto Naskh Arabic',sans-serif`;
  const col = (MS_PAINT[o.kind] || MS_PAINT.comp)[0], dark = { blitz: '#3b1207', arcade: '#17133f' }[o.kind] || '#0d0b26';
  const rr = (X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
  const star = (X, Y, r) => { x.beginPath(); for (let i = 0; i < 16; i++) { const q = i % 2 ? r * 0.7654 : r, a = i * Math.PI / 8; x[i ? 'lineTo' : 'moveTo'](X + q * Math.cos(a), Y + q * Math.sin(a)); } x.closePath(); };
  x.fillStyle = col; x.fillRect(0, 0, W, W);
  x.strokeStyle = 'rgba(255,255,255,.14)'; x.lineWidth = 3;
  for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { star(90 + i * 180 - 90, 150 + j * 180, 90); x.stroke(); }
  x.fillStyle = dark; x.fillRect(0, 0, W, 150);
  logoCanvas(x, 80, 37, 76, rr);
  x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = F(700, 44); x.fillText('Tehfiz Puzzles', 190, 76);
  x.font = F(700, 34); const w = x.measureText('Competitive').width; x.fillStyle = '#ffd34d'; rr(W - 80 - w - 48, 44, w + 48, 64, 32); x.fill(); x.fillStyle = '#17191c'; x.fillText('Competitive', W - 80 - w - 24, 78);
  x.textAlign = 'center';
  x.fillStyle = dark; star(W / 2, 410, 208); x.fill(); x.fillStyle = o.star || '#ffd34d'; star(W / 2, 410, 186); x.fill();
  x.fillStyle = '#17191c'; x.font = F(700, o.icon.length > 2 ? 96 : 124); x.fillText(o.icon, W / 2, 418);
  const fit = (t, z, y, f) => { x.font = F(f, z); while (x.measureText(t).width > W - 160 && z > 26) { z -= 2; x.font = F(f, z); } x.fillText(t, W / 2, y); };
  x.fillStyle = col; x.fillRect(80, 640, W - 160, 380);   // the words stand clear of the stars
  x.fillStyle = '#ffd34d'; fit(o.kick === 'COMPETITIVE MILESTONE' ? 'Milestone reached' : o.kick, 40, 674, 700);
  x.fillStyle = '#fff'; fit(o.title, 78, 762, 700); fit(o.line || '', 38, 846, 400);
  x.fillStyle = 'rgba(255,255,255,.85)'; fit(o.foot || '', 32, 912, 400);
  x.fillStyle = '#fff'; fit('tehfiz.com/puzzles', 32, 994, 600);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}
const longDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
// pz13 (Emad): Share opens a small sheet with the picture, Share… (where the device can) and Download
let sheet = null, sharing = false;
async function shareCard(o, file, text, btn) {
  if (sharing) return;
  sharing = true;
  try { await openShare(o, file, text, btn); } catch (e) { /* no picture: nothing to show */ }
  sharing = false;
}
async function cardFonts() {   // pz23: the first picture waited for nothing, so it could be drawn before its font had loaded
  if (document.fonts && document.fonts.load) await Promise.race([Promise.all([400, 500, 700].map((w) => document.fonts.load(w + " 40px 'IBM Plex Sans'"))).catch(() => 0), new Promise((r) => setTimeout(r, 1200))]);
}
async function openShare(o, file, text, btn) {
  await cardFonts();
  const blob = await cardBlob(o); if (!blob) return;
  const f = new File([blob], file + '.png', { type: 'image/png' });
  let can = false; try { can = !!(navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) { can = false; }
  closeSheet();
  const url = URL.createObjectURL(blob);
  const el = document.createElement('div'); el.className = 'tzq-shsheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Share');
  el.innerHTML = `<div class="tzq-shbox"><img src="${url}" alt="${E(o.kick + ': ' + o.title)}">
    <div class="tzq-acts">${can ? '<button class="tzq-btn tzq-pri" data-s="share">Share…</button>' : ''}<button class="tzq-btn${can ? '' : ' tzq-pri'}" data-s="dl">Download</button><span class="tzq-sp"></span><button class="tzq-btn" data-s="x">Close</button></div>
    <div class="tzq-note tzq-shmsg" aria-live="polite"></div></div>`;
  const msg = (t) => { const m = el.querySelector('.tzq-shmsg'); if (m) m.textContent = t; };
  el.addEventListener('click', async (e) => {
    if (e.target === el) { closeSheet(); return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.s === 'x') { closeSheet(); return; }
    if (b.dataset.s === 'dl') {
      const a = document.createElement('a'); a.href = url; a.download = file + '.png';
      document.body.appendChild(a); a.click(); a.remove(); msg('Picture saved to your downloads.'); return;
    }
    if (b.dataset.s === 'share') { try { await navigator.share({ files: [f], title: 'Tehfiz Puzzles', text }); } catch (er) { /* closed the share sheet */ } }
  });
  // pz23: the sheet opens with its picture ready to show, not before it
  await Promise.race([el.querySelector('img').decode().catch(() => 0), new Promise((r) => setTimeout(r, 1500))]);
  document.body.appendChild(el);
  sheet = { el, url, back: btn };
  const fb = el.querySelector('.tzq-pri'); if (fb) fb.focus({ preventScroll: true });
}
function closeSheet() {
  if (!sheet) return;
  const { el, url, back } = sheet; sheet = null;
  el.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  if (back && back.isConnected) back.focus({ preventScroll: true });
}
// pz28: what is shared, apart from sharing it, so the pop-up can show it
const shareIt = (c, btn) => { if (c) shareCard(c.o, c.file, c.text, btn); };
const shareMs = (name, btn) => shareIt(msCard(name), btn);
function msCard(name) {
  const s = [side(false), side(true)].find((x) => x.ms.some((m) => m[1] === name)); if (!s) return null;
  const m = s.ms.find((x) => x[1] === name), d = s.got[name], n = s.full.length, rounds = `${n} ${s.comp ? 'competitive ' : ''}round${n === 1 ? '' : 's'}`;
  return { o: { kick: s.comp ? 'COMPETITIVE MILESTONE' : 'MILESTONE REACHED', icon: m[0], title: m[1], line: m[3], kind: msKind(m[1]), comp: s.comp || undefined,
    foot: `${d ? longDate(d + 'T12:00') + '  ·  ' : ''}${rounds}${s.comp ? '' : `  ·  best streak ${s.st.best} day${s.st.best === 1 ? '' : 's'}`}` },
  file: 'tehfiz-milestone-' + name.replace(/[^a-z0-9]+/gi, '-').toLowerCase(), text: `I reached "${name}" ${s.comp ? 'in competitive mode on' : 'in'} Tehfiz Puzzles.` };
}
const sharePerfect = (btn) => shareIt(perfectCard(), btn);
function perfectCard() {
  if (!G || !KINDS[G.kind]) return null;
  if (achAll()[G.kind]) return achCard(G.kind, true);   // pz19
  const K = KINDS[G.kind], w = isWholeR(G.range);
  return { o: { kick: 'PERFECT ROUND', icon: '★', title: K.name, kind: G.kind, line: `${fmt(G.score)} / ${fmt(ROUND_MAX)}${G.kind === 'where' ? (G.mode === 'ayah' ? '  ·  surah & ayah' : '  ·  by page') : ''}`,
    foot: `${longDate(Date.now())}  ·  ${w ? 'Whole Quran' : (G.range.label || '')}` },
  file: 'tehfiz-perfect-' + G.kind, text: `A perfect round of ${K.name} in Tehfiz Puzzles.` };
}
/* pz19 (Emad): achievements, apart from milestones. A perfect round can be scored again and again;
   prefs.ach = {kind: {n, last: 'YYYY-MM-DD'}}, counted when a round ends perfect, so the count
   outlives the log. Seeded once from the log and from the old perfect-round milestones. */
const OLD_PERFECT = { flow: 'Catch the Flow: 10 of 10', ends: 'Seal the Deal: 10 of 10', where: 'Perfect Spot the Spot' };
function achAll() {
  const a = {}; {
    logAll().filter((x) => x.full && !COMP[x.kind] && x.score >= (x.max || ROUND_MAX)).forEach((x) => {
      const o = a[x.kind] || (a[x.kind] = { n: 0, last: null }); o.n++; const d = dayKey(tOf(x)); if (!o.last || d > o.last) o.last = d;
    });
    Object.keys(OLD_PERFECT).forEach((k) => { const d = (prefs.ms || {})[OLD_PERFECT[k]]; if (d && !(a[k] && a[k].n)) a[k] = { n: 1, last: d }; });
  }
  // pz26: the count kept, or the rounds in the log where another device added more
  const o = joinAch(prefs.ach, a);
  if (JSON.stringify(o) !== JSON.stringify(prefs.ach)) { prefs.ach = o; savePrefs(); }
  return prefs.ach;
}
const ordinal = (n) => n + ([, 'st', 'nd', 'rd'][(n % 100 >> 3 ^ 1) && n % 10] || 'th');
const perfectWords = (k) => (k === 'where' ? 'the full ' + fmt(ROUND_MAX) : KINDS[k].n + ' out of ' + KINDS[k].n);
function achText(k, n) {   // the share caption (Emad: "I scored another 10 out of 10!")
  const K = KINDS[k];
  return n > 1 ? `I scored another ${k === 'where' ? 'perfect ' + fmt(ROUND_MAX) : perfectWords(k)} in ${K.name}! That's ${n} perfect rounds on Tehfiz Puzzles.`
    : `I scored a perfect ${k === 'where' ? fmt(ROUND_MAX) : perfectWords(k)} in ${K.name} on Tehfiz Puzzles!`;
}
function achHtml(page) {   // the four puzzles' perfect rounds
  const a = achAll();
  return Object.keys(KINDS).map((k) => {
    const o = a[k] || { n: 0, last: null }, K = KINDS[k];
    if (!page) return `<span class="tzq-ach tzq-c-${k}${o.n ? '' : ' none'}" title="${E(K.name)}: ${o.n} perfect round${o.n === 1 ? '' : 's'}"><i>★</i><b>${o.n ? '×' + o.n : '–'}</b><small>${E(K.name)}</small></span>`;
    return `<div class="tzq-mscard tzq-mk-${k}${o.n ? '' : ' locked'}"><div class="tzq-mstop"><i class="tzq-msi">★</i><div><b>Perfect ${E(K.name)}</b><small>${E(k === 'where' ? 'Score the full ' + fmt(ROUND_MAX) + ' in a round.' : 'Get all ' + K.n + ' right in a round.')} Can be scored again and again.</small></div><span class="tzq-achn">${o.n ? '×' + o.n : ''}</span></div>
      <div class="tzq-msfoot">${o.n ? `<span class="tzq-note">${o.n} perfect round${o.n === 1 ? '' : 's'} · last ${longDate(o.last + 'T12:00')}</span><span class="tzq-sp"></span><button class="tzq-btn tzq-sm tzq-msshare" data-a="ashare" data-k="${k}">Share</button>` : '<span class="tzq-note">Not yet</span>'}</div></div>`;
  }).join('');
}
const shareAch = (k, btn) => shareIt(achCard(k), btn);
function achCard(k, fromRound) {
  const K = KINDS[k], o = achAll()[k] || { n: 0 }; if (!o.n) return null;
  const w = fromRound && G ? isWholeR(G.range) : null;
  return { o: { kick: o.n > 1 ? 'ACHIEVEMENT  ·  ' + ordinal(o.n).toUpperCase() + ' TIME' : 'ACHIEVEMENT', icon: '★', title: 'Perfect ' + K.name, kind: k,
    line: (k === 'where' ? fmt(ROUND_MAX) + ' / ' + fmt(ROUND_MAX) : K.n + ' out of ' + K.n) + (fromRound && k === 'where' ? (G.mode === 'ayah' ? '  ·  surah & ayah' : '  ·  by page') : ''),
    foot: `${longDate(fromRound ? Date.now() : o.last + 'T12:00')}  ·  ${o.n} perfect round${o.n === 1 ? '' : 's'}${w == null ? '' : '  ·  ' + (w ? 'Whole Quran' : (G.range.label || ''))}` },
  file: 'tehfiz-perfect-' + k + '-' + o.n, text: achText(k, o.n) };
}
let homeOn = false, homeR = null;
function savedPortion() {
  const p = prefs.portion;
  // pz19 (Emad): a quick choice follows the memorisation map as it changes
  const q = p && (p.q || QOF[p.label]);
  if (q) { const m = mapStr(), s = m ? quickSet(q, m) : null; if (s && s.size) return toRange(s, [], QNAME[q] || p.label); if (q === 'mem' || !m) return { a: 1, b: 6236, only: null, label: 'Whole Quran' }; }
  if (p && p.a && p.b) return { a: p.a, b: p.b, only: p.only ? new Set(p.only) : null, label: p.label || '' };
  const m = mapStr();
  return m ? toRange(quickSet('mem', m), [], 'All memorised') : { a: 1, b: 6236, only: null, label: 'Whole Quran' };
}
function setPortion(r) {
  homeR = r;
  prefs.portion = r ? { a: r.a, b: r.b, only: r.only ? [...r.only] : null, label: r.label || '', q: QOF[r.label] || undefined } : null;
  savePrefs();
}
// pz20: the logo. tiles [x, y, colour] clockwise from top left; glyphs: ح ف ظ as outlines (font units, y up)
const PZ_LOGO = {"tiles":[[6,6,"#2f6fb0"],[52,6,"#187a62"],[52,52,"#e0a526"],[6,52,"#8a3d74"]],"glyphs":[null,{"d":"M463 -183 486 -305Q441 -314 400.0 -319.5Q359 -325 321 -325Q237 -325 173.5 -297.5Q110 -270 75.0 -219.0Q40 -168 40 -97Q40 -26 75.0 25.0Q110 76 173.5 103.5Q237 131 321 131H409V0H321Q254 0 223.5 -24.0Q193 -48 193 -97Q193 -146 223.5 -170.0Q254 -194 321 -194Q345 -194 380.0 -191.5Q415 -189 463 -183ZM105 357 90 476Q137 488 182.5 495.5Q228 503 272 503Q357 503 422.0 472.5Q487 442 524.5 386.5Q562 331 562 252V0H409V252Q409 310 372.5 340.5Q336 371 256 371Q232 371 193.0 367.5Q154 364 105 357Z","tx":63.55,"ty":30.79,"s":0.0314,"fill":"#fff"},{"d":"M394 0Q284 0 208.0 29.5Q132 59 93.0 117.0Q54 175 54 260Q54 284 57.0 310.0Q60 336 64.0 360.0Q68 384 72.0 402.5Q76 421 78 431L227 402Q224 387 219.0 363.0Q214 339 210.5 312.5Q207 286 207 262Q207 223 220.0 197.5Q233 172 258.0 157.0Q283 142 319.5 136.5Q356 131 403 131H862L826 99V398L857 372H746Q707 372 684.5 361.5Q662 351 652.5 325.0Q643 299 643 251Q643 198 652.5 172.5Q662 147 684.5 139.0Q707 131 746 131V10Q662 10 604.5 34.0Q547 58 518.5 111.5Q490 165 490 251Q490 332 518.5 388.0Q547 444 604.5 473.5Q662 503 746 503H979V0ZM683 596V718H837V596Z","tx":56.25,"ty":83.64,"s":0.03243,"fill":"#17191c"},{"d":"M20 0V131H730L603 22V224Q603 278 588.5 310.0Q574 342 548.0 357.0Q522 372 486 372Q443 372 404.5 354.0Q366 336 332.5 308.0Q299 280 271.0 248.0Q243 216 221.0 187.0Q199 158 185 141L153 245Q197 303 234.0 350.0Q271 397 310.0 431.5Q349 466 395.5 484.5Q442 503 505 503Q570 503 617.5 481.0Q665 459 696.0 420.0Q727 381 741.5 330.5Q756 280 756 224V0ZM90 131V703H243V131ZM384 596V718H538V596Z","tx":12.77,"ty":86.17,"s":0.03668,"fill":"#fff"}]};
function markSvg(x, y, c) {   // the ayah marker: a scalloped ring
  let d = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; d += `<circle cx="${(x + 21 + 12.5 * Math.cos(a)).toFixed(2)}" cy="${(y + 21 + 12.5 * Math.sin(a)).toFixed(2)}" r="3.4" fill="#fff"/>`; }
  return d + `<circle cx="${x + 21}" cy="${y + 21}" r="12.5" fill="#fff"/><circle cx="${x + 21}" cy="${y + 21}" r="8.3" fill="${c}"/>`;
}
function logoSvg(size, anim) {
  return `<svg class="tzq-logo${anim ? ' anim' : ''}" width="${size}" height="${size}" viewBox="4 4 92 92" aria-hidden="true">${PZ_LOGO.tiles.map(([x, y, c], i) => {
    const g = PZ_LOGO.glyphs[i];
    return `<g class="tzq-lt" style="--i:${i}"><rect x="${x}" y="${y}" width="42" height="42" rx="9" fill="${c}"/>${i === 0 ? markSvg(x, y, c) : `<path d="${g.d}" fill="${g.fill}" transform="translate(${g.tx} ${g.ty}) scale(${g.s} ${-g.s})"/>`}</g>`;
  }).join('')}</svg>`;
}
function logoCanvas(x, X, Y, S, rr) {   // the same logo on a canvas, S px square, top left at X, Y
  x.save(); x.translate(X, Y); x.scale(S / 92, S / 92); x.translate(-4, -4);
  PZ_LOGO.tiles.forEach(([tx, ty, c], i) => {
    x.fillStyle = c; rr(tx, ty, 42, 42, 9); x.fill();
    if (i === 0) {
      x.fillStyle = '#fff';
      for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; x.beginPath(); x.arc(tx + 21 + 12.5 * Math.cos(a), ty + 21 + 12.5 * Math.sin(a), 3.4, 0, Math.PI * 2); x.fill(); }
      x.beginPath(); x.arc(tx + 21, ty + 21, 12.5, 0, Math.PI * 2); x.fill();
      x.fillStyle = c; x.beginPath(); x.arc(tx + 21, ty + 21, 8.3, 0, Math.PI * 2); x.fill();
    } else if (window.Path2D) {
      const g = PZ_LOGO.glyphs[i]; x.save(); x.translate(g.tx, g.ty); x.scale(g.s, -g.s); x.fillStyle = g.fill; x.fill(new Path2D(g.d)); x.restore();
    }
  });
  x.restore();
}
let logoAnim = false;   // pz20: the tiles pop in when Puzzles opens, not on every redraw
const LOGO_HTML = () => logoSvg(26, logoAnim);
// pz16: a picture per puzzle, drawn on its colour band
const PICS = {
  where: '<svg width="96" height="72" viewBox="0 0 96 80"><rect x="18" y="8" width="60" height="68" rx="6" fill="#fff" opacity=".95"/><g stroke="#9db8d8" stroke-width="3" stroke-linecap="round"><path d="M28 22h40M28 32h40M28 42h28M28 52h40M28 62h34"/></g><path d="M66 30c-6 0-10 4-10 10 0 8 10 16 10 16s10-8 10-16c0-6-4-10-10-10z" fill="#e0a526"/><circle cx="66" cy="40" r="4" fill="#2f6fb0"/></svg>',
  flow: '<svg width="110" height="64" viewBox="0 0 110 70"><rect x="6" y="12" width="44" height="14" rx="7" fill="#fff"/><rect x="6" y="34" width="30" height="14" rx="7" fill="#fff" opacity=".55"/><path d="M58 41h28m-9-9 9 9-9 9" stroke="#e0a526" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="92" y="34" width="12" height="14" rx="6" fill="#fff"/></svg>',
  twins: '<svg width="100" height="64" viewBox="0 0 100 64"><rect x="14" y="14" width="64" height="14" rx="7" fill="#fff"/><rect x="24" y="36" width="64" height="14" rx="7" fill="#fff" opacity=".6"/><circle cx="62" cy="21" r="5" fill="#e0a526"/><circle cx="54" cy="43" r="5" fill="#e0a526"/></svg>',
  ends: '<svg width="100" height="64" viewBox="0 0 100 64"><rect x="14" y="14" width="44" height="14" rx="7" fill="#17191c"/><rect x="14" y="36" width="32" height="14" rx="7" fill="#17191c"/><circle cx="72" cy="38" r="14" fill="#fff" stroke="#17191c" stroke-width="4"/><path d="M65 38l5 5 9-10" stroke="#17191c" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
/* pz19 (Emad): the same bar in the apps and on /puzzles/. Right side: the account button, ⚙, and ✕
   inside the apps. In the apps both go to the app's own: its account button and its Settings. */
function hostAcct() { return document.querySelector('.tzh-bar [data-tsy="acct"], #tclNavBtn'); }
function acctInfo() {
  if (cfg.account) { try { return cfg.account(); } catch (e) { return null; } }
  const el = hostAcct(); if (!el || el.offsetParent === null && !el.closest('.tzh-bar')) return null;
  const c = el.cloneNode(true); c.querySelectorAll('.tzh-dot').forEach((x) => x.remove());
  const t = (c.textContent || '').replace(/[\u{1F464}]/gu, '').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  return { label: t, round: el.classList.contains('tzh-av') || t.length <= 2, title: el.getAttribute('title') || el.getAttribute('aria-label') || t };
}
function barRight() {
  const a = acctInfo();
  const acct = a ? `<button class="tzq-tb${a.round ? ' tzq-tbav' : ''}" data-a="hacct" title="${E(a.title || a.label)}" aria-label="${E(a.title || a.label)}">${E(a.label)}</button>` : '';
  const gear = (cfg.onSettings || !cfg.standalone) ? '<button class="tzq-tb tzq-hgear" data-a="hset" aria-label="Settings" title="Settings">⚙</button>' : '';
  return sndBtn('tzq-tb') + acct + gear + (cfg.standalone ? '' : '<button class="tzq-tb tzq-tbx" data-a="hclose" aria-label="Close">✕</button>');
}
function barAccount() {
  if (cfg.onAccount) { cfg.onAccount(); return; }
  const el = hostAcct(); closeHome(); if (el) el.click();
}
function barSettings() {
  if (cfg.onSettings) { cfg.onSettings(); return; }
  closeHome();
  if (typeof window.openSettings === 'function') { window.openSettings(); if (typeof window.switchSetTab === 'function') { try { window.switchSetTab('display'); } catch (e) { /* */ } } }
}
// pz16: the next milestone not yet reached, with a bar where it can be counted
function nextMsHtml(s) {
  const nx = s.ms.find((m) => !m[2] && m[5]) || s.ms.find((m) => !m[2]), kick = `Next ${s.comp ? 'competitive' : 'casual'} milestone`;   // rather one whose progress can be shown
  if (!nx) return `<div class="tzq-nextms"><span class="tzq-kick">${s.comp ? 'Competitive' : 'Casual'} milestones</span><b>All reached</b><span class="tzq-note">Every one of them is yours. Well done.</span></div>`;
  const [, name, , what, have, need] = nx, left = Math.max(0, need - have);
  const barH = need ? `<div class="tzq-mbar" role="img" aria-label="${fmt(have)} of ${fmt(need)}"><i style="width:${Math.min(100, Math.round(have / need * 100))}%"></i></div>` : '';
  const line = /streak/.test(name) ? (left === 1 ? '1 more day. ' : left + ' more days. ') + 'Play a full casual round each day.' : /rounds?$/.test(name) ? left + ' more round' + (left === 1 ? '' : 's') + ' to go.' : what + (have ? ' Best so far: ' + fmt(have) + '.' : '');
  return `<div class="tzq-nextms" tabindex="0" data-a="hms" aria-label="${kick}: ${E(name)}. Open the milestones page"><span class="tzq-kick">${kick}</span><b>${E(name)}</b>${barH}<span class="tzq-note">${E(line)}</span></div>`;
}
const compTab = () => !!CP && prefs.tab === 'compete';   // pz27
function homeHtml() {
  const L = logAll(), st = streaks(L), now = Date.now(), w0 = weekStart(now), today = dayStart(now);
  const played = new Set(L.filter((x) => x.full).map((x) => dayKey(tOf(x))));
  const dots = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => {
    const t = addDays(w0, i), k = dayKey(t);
    const cls = played.has(k) ? 'on' : st.rest.has(k) ? 'rest' : t > today ? 'fut' : '';
    return `<i class="${cls}${t === today ? ' today' : ''}" title="${E(new Date(t).toLocaleDateString('en-GB', { weekday: 'long' }) + (played.has(k) ? ': played' : st.rest.has(k) ? ': rest day' : ''))}">${d}</i>`;
  }).join('');
  const sub = st.cur ? (st.todayDone ? 'Played today. ' : 'Play one round today to keep it. ') + 'Best ever: ' + st.best + ' day' + (st.best === 1 ? '' : 's') + '.'
    : (st.best ? 'Best ever: ' + st.best + ' day' + (st.best === 1 ? '' : 's') + '. Play a full round to start again.' : 'Play a full round to start a streak.');
  const streak = `<div class="tzq-hero"><div class="tzq-weekc"><div class="tzq-wtop"><span class="tzq-kick">This week</span><div class="tzq-week" aria-label="This week">${dots}</div></div>
      <b class="tzq-wbig">${st.cur} day streak</b><span class="tzq-wsub">${E(sub)} One missed day a week is forgiven.</span></div>${nextMsHtml(side(compTab()))}</div>`;
  const DESC = { where: 'A passage with no page or ayah numbers. Find where it is.', flow: 'Pick the ayah that follows, from four.', twins: 'Ayahs that read almost the same. Pick the right wording.', ends: 'An ayah with its ending hidden. Pick how it ends, from four.' };
  const SHORT = { where: 'Find where a passage is.', flow: 'Pick the ayah that comes next.', twins: 'Tell look-alike ayahs apart.', ends: 'Pick how the ayah ends.' };   // pz23: phones
  const games = Object.keys(KINDS).map((k, i) => {
    const K = KINDS[k], mode = k === 'where' ? prefs.mode : null, max = ROUND_MAX;
    const rs = rounds(L, k, mode), last = rs[rs.length - 1];
    const bw = rs.filter((x) => x.whole), bo = rs.filter((x) => !x.whole);
    const bestW = bw.length ? Math.max(...bw.map((x) => x.score)) : null, bestO = bo.length ? Math.max(...bo.map((x) => x.score)) : null;
    const modeSw = k === 'where' ? `<div class="tzq-seg tzq-gmode" role="group" aria-label="Guess by (chosen before the round)"><button data-hmode="page" aria-pressed="${mode === 'page'}">By page</button><button data-hmode="ayah" aria-pressed="${mode === 'ayah'}">Surah &amp; ayah</button></div>` : '';
    // pz10: the Play button sits right under the description, at the same height on every card (the
    // cards share their rows), so it does not move as the stats below it grow
    return `<div class="tzq-gcard tzq-c-${k}" data-play="${k}"><div class="tzq-band" aria-hidden="true">${PICS[k] || ''}</div><div class="tzq-grow"><b>${K.name}</b><span class="tzq-sp"></span><kbd class="tzq-k">${i + 1}</kbd></div>
      <small class="tzq-gdesc">${DESC[k]}</small><small class="tzq-gshort">${SHORT[k]}</small>${modeSw || '<span class="tzq-gmode0"></span>'}
      <button class="tzq-btn tzq-gplay" data-play="${k}">Play</button>
      <div class="tzq-gbests">${bestW == null
        ? `<div class="tzq-gbest${bestO == null ? ' none' : ''}">${bestO == null ? '–' : fmt(bestO)} <small>best</small></div>`   // pz11 (Emad): one best until a whole-Quran round is played
        : `<div class="tzq-gbest">${fmt(bestW)} <small>best · whole Quran</small></div>${bestO == null ? '' : `<div class="tzq-gbest tzq-gbest2">${fmt(bestO)} <small>best · chosen range</small></div>`}`}</div>
      ${spark(rs, max)}
      <div class="tzq-gmeta"><span>Last ${last ? fmt(last.score) + ' / ' + fmt(max) : '–'}</span><span>${rs.length} round${rs.length === 1 ? '' : 's'}${k === 'where' ? (mode === 'ayah' ? ' · surah &amp; ayah' : ' · by page') : ''}</span></div></div>`;
  }).join('');
  const sd = side(compTab()), ms = sd.ms;
  if (msPage) return msPageHtml(sd);
  if (rdPage) return rdPageHtml();
  const nGot = ms.filter((m) => m[2]).length;
  const badges = `<div class="tzq-hcard tzq-msbox" tabindex="0" aria-label="Milestones: open the page"><div class="tzq-grow"><h3>${sd.comp ? 'Competitive' : 'Casual'} milestones</h3><span class="tzq-note">${nGot} of ${ms.length}</span><span class="tzq-sp"></span><button class="tzq-btn tzq-sm" data-a="hms">See all ›</button></div>
    <div class="tzq-mbar"><i style="width:${(nGot / ms.length * 100).toFixed(0)}%"></i></div>
    <div class="tzq-badges">${ms.map(([i, n, ok]) => `<span class="tzq-badge tzq-mk-${msKind(n)}${ok ? '' : ' locked'}"><i>${i}</i><span>${E(n)}</span></span>`).join('')}</div>
    ${sd.comp ? CP.badges() : `<div class="tzq-grow tzq-achh"><h3>Achievements</h3><span class="tzq-note">perfect rounds, again and again</span></div>
    <div class="tzq-achs">${achHtml(false)}</div>`}</div>`;
  const recent = L.slice().reverse().slice(0, 40);
  const recentH = `<div class="tzq-hcard tzq-rcard"><div class="tzq-grow"><h3>Recent rounds</h3><span class="tzq-note">${L.filter((x) => x.full).length} full</span><span class="tzq-sp"></span>${L.length ? '<button class="tzq-btn tzq-sm" data-a="hrounds">See all ›</button>' : ''}</div>
    ${recent.length ? `<div class="tzq-rlist tzq-rscroll" tabindex="0" aria-label="Recent rounds">${recent.map((x) => roundRow(x, fmtWhen(tOf(x)))).join('')}</div>`
      : '<p class="tzq-note">No rounds yet. Pick a puzzle above.</p>'}</div>`;
  const comp = compTab(), tab = (id, t, d) => `<button data-a="tab" data-t="${id}" aria-pressed="${(id === 'compete') === comp}"><b>${t}</b><small>${d}</small></button>`;   // pz27
  const tabs = CP ? `<div class="tzq-modew"><span id="tzqModeL">Playing mode</span><div class="tzq-modes" role="group" aria-labelledby="tzqModeL">${tab('casual', 'Casual', 'One puzzle at a time, any range')}${tab('compete', 'Competitive', 'All four mixed, against the clock')}</div></div>` : '';
  let extra = ''; try { extra = cfg.homeExtra ? cfg.homeExtra() || '' : ''; } catch (e) { extra = ''; }
  const pill = `<span class="tzq-pill" title="${st.cur} day streak"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3 0-3-1-5 1-8z" fill="#ff8a3d"/></svg>${st.cur}<span class="tzq-pilt"> day streak</span></span>`;
  return `<div class="tzq-top tzq-htop"><div class="tzq-topin">${LOGO_HTML()}<b>Tehfiz Puzzles</b><span class="tzq-sp"></span>${pill}${cfg.topHtml ? cfg.topHtml(comp) : ''}${barRight()}</div></div>
    <div class="tzq-frame tzq-hframe">${tabs}${comp ? '' : rangeBar()}${L.some((x) => x.full) ? streak : ''}${comp ? CP.home(L) : `<div class="tzq-games">${games}</div>`}${L.some((x) => x.full) ? '' : streak}<div class="tzq-hcols">${badges}${recentH}</div>${extra}</div>`;
}
// pz10 (Emad): the range is the first thing on the page, labelled, with what it means for scores
// pz12 (Emad): the milestones page, opened from the Milestones box; each one reached can be shared
let msPage = false;
function msPageHtml({ ms, got, comp }) {
  const cards = ms.map(([i, n, ok, d, have, need]) => {
    const pr = ok || !need ? null : [have, need];
    const foot = ok ? `<div class="tzq-msfoot"><span class="tzq-note">Reached${got[n] ? ' ' + longDate(got[n] + 'T12:00') : ''}</span><span class="tzq-sp"></span><button class="tzq-btn tzq-sm tzq-msshare" data-a="mshare" data-ms="${E(n)}">Share</button></div>`
      : pr ? `<div class="tzq-msfoot"><span class="tzq-mbar"><i style="width:${Math.min(100, pr[0] / pr[1] * 100).toFixed(0)}%"></i></span><span class="tzq-note tzq-mono">${fmt(Math.min(pr[0], pr[1]))} / ${fmt(pr[1])}</span></div>` : '<div class="tzq-msfoot"><span class="tzq-note">Not yet</span></div>';
    return `<div class="tzq-mscard tzq-mk-${msKind(n)}${ok ? '' : ' locked'}"><div class="tzq-mstop"><i class="tzq-msi">${i}</i><div><b>${E(n)}</b><small>${E(d || '')}</small></div></div>${foot}</div>`;
  }).join('');
  return `<div class="tzq-top tzq-htop"><div class="tzq-topin"><button class="tzq-btn tzq-sm tzq-dark" data-a="msback">‹ Puzzles</button><b>${comp ? 'Competitive milestones' : 'Casual milestones &amp; achievements'}</b><span class="tzq-sp"></span>${cfg.standalone ? '' : '<button class="tzq-x" data-a="hclose" aria-label="Close">✕</button>'}</div></div>
    <div class="tzq-frame tzq-hframe">${comp ? CP.sky : ''}${comp ? CP.badges(true) : ''}<h3 class="tzq-msh">${comp ? 'Competitive' : 'Casual'} milestones <span class="tzq-note">${ms.filter((m) => m[2]).length} of ${ms.length} · each reached once</span></h3><div class="tzq-mslist">${cards}</div>${comp ? '' : `
      <h3 class="tzq-msh">Achievements <span class="tzq-note">perfect rounds · score them again and again</span></h3><div class="tzq-mslist">${achHtml(true)}</div>`}</div>`;
}
function openMs(on) { msPage = on; redrawHome(); const h = $('tzqHome'); if (h) { h.scrollTop = 0; const f = h.querySelector(on ? '[data-a="msback"]' : '.tzq-msbox'); if (f) f.focus({ preventScroll: true }); } }
function rangeBar() {
  const w = isWholeR(homeR);
  return `<div class="tzq-range${w ? ' whole' : ''}"><span class="tzq-rlab">Range:</span>
    <button class="tzq-rbox" data-a="hportion" aria-label="Range: ${E(homeR ? homeR.label : 'nothing chosen')}. Change">${E(homeR ? homeR.label : 'Choose a range')} <span aria-hidden="true">▾</span></button>
    ${w ? '' : '<button class="tzq-btn tzq-sm" data-a="hwhole">Whole Quran</button>'}
    <span class="tzq-rnote">${newHere() ? 'Tap to choose the part you know.' : w ? 'Questions come from all 604 pages.' : 'Questions come only from this part. Scores are kept for every range.'}</span></div>`;
}
const night = (h) => h.classList.toggle('tzq-comp', compTab() && !rdPage);   // pz29: Compete has a look of its own (tehfiz-compete.js)
function homeEl() {
  let h = $('tzqHome');
  if (!h) {
    h = document.createElement('div'); h.id = 'tzqHome'; h.className = 'tzq-home';
    h.setAttribute('role', 'dialog'); h.setAttribute('aria-modal', 'true'); h.setAttribute('aria-label', 'Puzzles');
    document.body.appendChild(h);
    h.addEventListener('click', onHomeClick);
  }
  return h;
}
function home() {
  settle(); follow();   // pz26
  if (G && G.paused) { resumeGame(); return; }   // pz23
  injectCss();
  if (window.TehfizPractice && TehfizPractice.closeHome) TehfizPractice.closeHome();
  if (window.TehfizPractice && TehfizPractice.isOpen && TehfizPractice.isOpen()) TehfizPractice.close();
  if (!homeR || (prefs.portion && QOF[prefs.portion.label])) homeR = savedPortion();   // pz19: in step with the map
  homeOn = true;
  const h = homeEl();
  logoAnim = true; h.innerHTML = homeHtml(); logoAnim = false; night(h);
  h.classList.add('open');
  document.body.classList.add('tzq-homeon');
  warmSoon();   // pz25
  if (CP) CP.look();   // pz33: a badge won since
  sndReady();   // pz34
  const f = h.querySelector('.tzq-gplay'); if (f) f.focus({ preventScroll: true });
}
function redrawHome() { if (settle()) syncRounds(true); const h = $('tzqHome'); if (h && homeOn) { if (CP) CP.look(); warmSoon(); const y = h.scrollTop; h.innerHTML = homeHtml(); night(h); h.scrollTop = y; } }
function closeHome() {
  homeOn = false; msPage = false; rdPage = false;
  const h = $('tzqHome'); if (h) { h.classList.remove('open'); h.innerHTML = ''; }
  document.body.classList.remove('tzq-homeon');
}
function homeOpen() { return homeOn; }
function changePortion(then) {
  pickPortion(newHere() ? null : homeR, (x) => { if (x) { setPortion(x); if (then) { then(x); return; } } redrawHome(); }, { title: 'Play which part?', key: 'puzzles' });
}
function play(k) {
  if (!KINDS[k]) return;
  if (newHere()) { askFirst(k); return; }   // pz23
  if (!homeR) { changePortion((r) => start(k, r)); return; }
  if (prefs.portion && QOF[prefs.portion.label]) homeR = savedPortion();   // pz19: the map may have changed
  start(k, homeR);
}
/* pz23: someone new, with no map, no range chosen and no rounds, is asked what they know before their
   first puzzle. Before, it was played over the whole Quran. The answer is the range, so it is asked once. */
function newHere() { return !prefs.portion && !mapStr() && !logAll().length; }
let first = null;
function askFirst(k) {
  injectCss();
  const s = document.createElement('div'); s.className = 'tzq-sheet open tzq-first tzq-c-' + k; s.id = 'tzqFirst';
  s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-label', 'What have you memorised?');
  const o = (f, t, d) => `<button class="tzq-fopt" data-f="${f}"><b>${t}</b><small>${d}</small></button>`;
  s.innerHTML = `<div class="tzq-card"><div class="tzq-head"><b>What have you memorised?</b><span class="tzq-sp"></span><button class="tzq-x" data-f="x" aria-label="Close">✕</button></div>
    <div class="tzq-note">The questions come only from the part you choose. You can change it any time under Range.</div>
    <div class="tzq-fopts">${o('30', 'Juz 30', 'The short surahs, An-Nabaʾ to An-Nās')}${o('29', 'Juz 29 and 30', 'Al-Mulk to An-Nās')}${o('pick', 'Choose juz or pages…', 'Any juz, or single pages')}${o('all', 'Whole Quran', 'Anything can come up')}</div></div>`;
  s.addEventListener('click', (e) => {
    if (e.target === s) { closeFirst(); return; }
    const b = e.target.closest('button'); if (!b) return;
    const f = b.dataset.f; closeFirst();
    if (f === 'x') return;
    if (f === 'pick') { changePortion((r) => start(k, r)); return; }
    const sel = quickSet(f === 'all' ? 'all' : 'clear'); if (f !== 'all') for (let j = +f; j <= 30; j++) juzHalves(j).forEach((h) => sel.add(h));
    setPortion(toRange(sel, [], labelOf(sel, [], null))); redrawHome(); start(k, homeR);
  });
  document.body.appendChild(s); first = { s, k };
  s.querySelector('.tzq-fopt').focus({ preventScroll: true });
}
function closeFirst() {
  if (!first) return; const { s, k } = first; first = null; s.remove();
  const b = document.querySelector('#tzqHome .tzq-gplay[data-play="' + k + '"]'); if (b) b.focus({ preventScroll: true });
}
function onHomeClick(e) {
  const b = e.target.closest('button');
  if (b && b.dataset.hmode) { prefs.mode = b.dataset.hmode; savePrefs(); redrawHome(); return; }   // pz6: the mode is set here, before the round, and stays for the whole round
  if (b && b.dataset.a === 'snd') { flipSound(redrawHome); const f = document.querySelector('#tzqHome [data-a="snd"]'); if (f) f.focus({ preventScroll: true }); return; }   // pz27
  if (b && b.dataset.a === 'tab') { const turn = prefs.tab !== b.dataset.t && b.dataset.t === 'compete'; prefs.tab = b.dataset.t; savePrefs(); sfx('page'); redrawHome(); if (turn && CP) CP.turn(); const f = document.querySelector(`#tzqHome [data-t="${b.dataset.t}"]`); if (f) f.focus({ preventScroll: true }); return; }
  if (compTab() && CP.homeClick(b, e.target)) return;
  if (b && b.dataset.a === 'mshare') { shareMs(b.dataset.ms, b); return; }
  if (b && b.dataset.a === 'ashare') { shareAch(b.dataset.k, b); return; }   // pz19
  if (b && b.dataset.a === 'hacct') { barAccount(); return; }                  // pz19: the one bar
  if (b && b.dataset.a === 'hset') { barSettings(); return; }
  if (b && b.dataset.a === 'msback') { openMs(false); return; }
  if (b && b.dataset.a === 'hrounds') { openRounds(true); return; }
  if (b && b.dataset.a === 'rdback') { openRounds(false); return; }
  if (b && b.dataset.a === 'rdkind') { rdKind = b.dataset.k; rdDays = 14; redrawHome(); return; }
  if (b && b.dataset.a === 'rdmore') { rdDays += 14; redrawHome(); return; }
  if ((b && b.dataset.a === 'hms') || (!b && e.target.closest('.tzq-msbox,.tzq-nextms'))) { openMs(true); return; }
  if (!b) { const card = e.target.closest('.tzq-gcard'); if (card) play(card.dataset.play); return; }
  if (b.dataset.a === 'hclose') { if (!cfg.standalone) closeHome(); return; }
  if (b.dataset.a === 'hportion') { changePortion(); return; }
  if (b.dataset.a === 'hwhole') { setPortion({ a: 1, b: 6236, only: null, label: 'Whole Quran' }); redrawHome(); return; }
  if (b.dataset.play) { play(b.dataset.play); return; }
  if (b.dataset.a && cfg.onHomeAction) cfg.onHomeAction(b.dataset.a, b, e);   // pz14: the app's own cards and buttons
}
function homeKey(e) {
  if (!homeOn || isOpen() || pickOpen()) return false;
  if (window.TehfizRange && TehfizRange.isOpen && TehfizRange.isOpen()) return false;
  const t = e.target; if (t && t.closest && t.closest('input,textarea,select')) return false;
  const nm = e.key && e.key.length === 1 ? (/[A-Z]/.test(e.key) ? 'Shift+' + e.key : e.key) : null;
  const keyOf = (id, d) => { try { const a = window.TehfizKeys && TehfizKeys.list().find((x) => x.id === id); return a ? a.key : d; } catch (er) { return d; } };
  if (msPage && e.key === 'Escape') { openMs(false); return true; }
  if (rdPage && e.key === 'Escape') { openRounds(false); return true; }
  if (!msPage && (e.key === 'Enter' || e.key === ' ') && t && t.classList && (t.classList.contains('tzq-msbox') || t.classList.contains('tzq-nextms'))) { openMs(true); return true; }
  if (e.key === 'Escape' || (nm && nm === keyOf('puzzles', 'q'))) { if (!cfg.standalone) closeHome(); return true; }   // the app's key handler stands aside while a dialog is up
  if (nm && nm === keyOf('practice', 'm') && window.TehfizPractice) { closeHome(); TehfizPractice.toggle(); return true; }
  if (compTab()) { if (/^[12]$/.test(e.key) && !msPage && !rdPage) { CP.play(Object.keys(COMP)[+e.key - 1]); return true; } return false; }
  const ks = Object.keys(KINDS);
  if (/^[1-4]$/.test(e.key) && !msPage && !rdPage) { play(ks[+e.key - 1]); return true; }
  return false;
}
function toggle() { if (homeOn && !isOpen()) closeHome(); else { if (isOpen()) close(); home(); } }

/* ── keys and wiring ─────────────────────────────────────────────────────── */
function onKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (sheet) { if (e.key === 'Escape') { closeSheet(); e.preventDefault(); } if (e.key.length === 1 || e.key === 'Escape') e.stopImmediatePropagation(); return; }
  if (bpop) { badgeKey(e); return; }   // pz33
  if (first) { if (e.key === 'Escape') { closeFirst(); e.preventDefault(); } if (e.key.length === 1 || e.key === 'Escape') e.stopImmediatePropagation(); return; }   // pz23
  const did = pickKey(e) || gameKey(e) || homeKey(e);
  if (did) { e.preventDefault(); e.stopImmediatePropagation(); }
  else if ((isOpen() || homeOn) && !(e.target && e.target.closest && e.target.closest('input')) && e.key.length === 1) e.stopImmediatePropagation();   // the app's own letter keys stay quiet behind a puzzle
}

let cssDone = false;
function injectCss() {
  if (cssDone) return; cssDone = true;
  const st = document.createElement('style'); st.id = 'tzqCss';
  st.textContent = `
.tzq-sheet{position:fixed;inset:0;z-index:1410;background:rgba(10,12,14,.38);display:none;align-items:flex-end;justify-content:center;padding:16px;}
.tzq-sheet.open{display:flex;}
@media(min-width:641px){.tzq-sheet{align-items:center;}}
.tzq-card{background:var(--parchment,#fff);color:var(--ink,#17191c);border-radius:14px;padding:16px;width:min(620px,100%);max-height:90vh;overflow:auto;font-family:var(--ui-font,system-ui,sans-serif);box-shadow:0 12px 40px rgba(0,0,0,.25);display:grid;gap:10px;box-sizing:border-box;}
.tzq-head,.tzq-top,.tzq-foot,.tzq-quick,.tzq-acts,.tzq-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
.tzq-sp{flex:1 1 auto;}
.tzq-k,.tzq-btn kbd{font:500 11px ui-monospace,'IBM Plex Mono',monospace;border:1px solid currentColor;border-radius:4px;padding:0 5px;opacity:.6;}
.tzq-btn{background:var(--parchment,#fff);color:var(--ink,#17191c);border:1px solid var(--border2,rgba(0,0,0,.2));border-radius:8px;padding:8px 13px;font:500 14px var(--ui-font,system-ui,sans-serif);cursor:pointer;min-height:40px;display:inline-flex;align-items:center;gap:6px;}
.tzq-btn.tzq-sm{min-height:34px;padding:5px 11px;font-size:13px;}
.tzq-btn.tzq-pri{background:var(--ink,#17191c);color:var(--parchment,#fff);border-color:var(--ink,#17191c);}
.tzq-btn[disabled]{opacity:.45;cursor:default;}
.tzq-link{background:none;border:0;color:var(--ink2,#3f444b);font:500 13px var(--ui-font,system-ui,sans-serif);cursor:pointer;justify-self:start;padding:4px 0;text-decoration:underline;text-underline-offset:3px;}
.tzq-note{font-size:13px;color:var(--ink3,#626973);}
.tzq-legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12.5px;color:var(--ink3,#626973);}
.tzq-legend span::before{content:"";display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px;}
.tzq-lo::before{background:var(--tzq-o);}.tzq-lr::before{background:var(--tzq-r);}.tzq-ln::before{background:var(--tzq-n);}.tzq-ls::before{box-shadow:inset 0 0 0 2px var(--ink,#17191c);}
:root{--tzq-g:#3e9b2f;--tzq-o:var(--tzq-g);--tzq-r:color-mix(in srgb,var(--tzq-g) 42%,#fff);--tzq-n:repeating-linear-gradient(45deg,var(--ink,#17191c) 0 2px,#fff 2px 4px);}
:root[data-tz-mode="dark"]{--tzq-g:#7bc96a;--tzq-r:color-mix(in srgb,var(--tzq-g) 42%,#1c1f23);}
.tzq-map{display:grid;grid-template-columns:repeat(10,1fr);gap:5px;}
@media(max-width:520px){.tzq-map{grid-template-columns:repeat(6,1fr);}}
.tzq-jz{position:relative;aspect-ratio:1.45;border:1px solid var(--border2,rgba(0,0,0,.2));border-radius:6px;background:var(--parchment,#fff);color:var(--ink2,#3f444b);font:500 12.5px ui-monospace,'IBM Plex Mono',monospace;cursor:pointer;padding:0;overflow:hidden;}
.tzq-jz.no{color:var(--ink3,#626973);opacity:.75;}
.tzq-jz.part{box-shadow:inset 0 0 0 2px var(--ink,#17191c);}
.tzq-jz.full{background:var(--ink,#17191c);color:var(--parchment,#fff);border-color:var(--ink,#17191c);}
.tzq-jz.cur{outline:2px solid var(--gold,#c9a227);outline-offset:1px;}
.tzq-bar{position:absolute;left:0;right:0;bottom:0;height:4px;display:flex;background:transparent;}
.tzq-bar i{display:block;height:100%;}
.tzq-mo{background:var(--tzq-o);}.tzq-mr{background:var(--tzq-r);}.tzq-mn{background:var(--tzq-n);}
.tzq-more{background:var(--parchment2,#ecece8);border-radius:10px;padding:10px;border-top:3px solid var(--ink,#17191c);display:grid;gap:8px;}
.tzq-pghead{font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:var(--ink3,#626973);}
.tzq-pghead .tzq-note{text-transform:none;letter-spacing:0;}
.tzq-pgs{display:grid;grid-template-columns:repeat(auto-fill,minmax(46px,1fr));gap:5px;}
.tzq-pg{border:1px solid var(--border2,rgba(0,0,0,.2));border-radius:14px;background:var(--parchment,#fff);color:var(--ink2,#3f444b);font:500 12px ui-monospace,'IBM Plex Mono',monospace;padding:6px 0;cursor:pointer;border-bottom-width:3px;}
.tzq-pg.tzq-co{border-bottom-color:var(--tzq-g);}.tzq-pg.tzq-cr{border-bottom-color:color-mix(in srgb,var(--tzq-g) 42%,#fff);}.tzq-pg.tzq-cn{border-bottom-color:var(--ink,#17191c);border-bottom-style:dashed;}
.tzq-pg.on,.tzq-pg.sel{background:var(--ink,#17191c);color:var(--parchment,#fff);}
.tzq-pg.half{box-shadow:inset 0 0 0 2px var(--ink,#17191c);}
.tzq-pg.ans,.tzq-part.ans{box-shadow:inset 0 0 0 2px var(--tzq-g);}
.tzq-chip{display:inline-flex;align-items:center;gap:4px;background:var(--parchment,#fff);border-radius:14px;padding:3px 4px 3px 10px;font:500 12.5px ui-monospace,monospace;}
.tzq-chip button{border:0;background:none;cursor:pointer;font-size:14px;color:var(--ink3,#626973);}
.tzq-foot{border-top:1px solid var(--border,rgba(0,0,0,.12));padding-top:10px;}
.tzq-sum{font-size:14px;font-weight:500;}
.tzq-game{position:fixed;inset:0;z-index:1400;background:var(--parchment2,#ecece8);display:none;overflow:auto;font-family:var(--ui-font,system-ui,sans-serif);color:var(--ink,#17191c);}
.tzq-game.open{display:block;}
.tzq-frame{max-width:760px;margin:0 auto;padding:12px 14px 40px;display:grid;gap:12px;}
.tzq-top{position:sticky;top:0;z-index:2;background:var(--chrome,#17191c);color:#e8e9ea;padding:8px 14px;}
.tzq-topin{flex:1;max-width:760px;margin:0 auto;display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
.tzq-top .tzq-pill{background:rgba(255,255,255,.12);color:#e8e9ea;}
.tzq-pill{display:inline-flex;align-items:center;gap:5px;background:var(--parchment,#fff);border-radius:14px;padding:4px 10px;font-size:12.5px;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.tzq-pill small{opacity:.7;}
.tzq-x{background:none;border:0;color:inherit;font-size:18px;cursor:pointer;min-width:40px;min-height:36px;}
.tzq-body{display:grid;gap:12px;background:var(--parchment,#fff);border-radius:12px;padding:14px;}
.tzq-body.busy{opacity:.7;}
.tzq-passage{font-family:'UthmanicHafs','Scheherazade New','Amiri',serif;font-size:clamp(22px,3vw,28px);line-height:2;direction:rtl;text-align:right;background:var(--parchment2,#ecece8);border-radius:10px;padding:12px 16px;}
.tzq-hint{display:block;direction:ltr;text-align:left;font:500 13px var(--ui-font,system-ui,sans-serif);color:var(--ink3,#626973);}
.tzq-step{font-size:14px;color:var(--ink2,#3f444b);font-weight:500;}
.tzq-seg{display:inline-flex;border:1px solid var(--border2,rgba(0,0,0,.2));border-radius:10px;overflow:hidden;justify-self:start;}
.tzq-seg button{background:transparent;color:var(--ink2,#3f444b);border:0;padding:8px 14px;font:500 13.5px var(--ui-font,system-ui,sans-serif);cursor:pointer;}
.tzq-seg button+button{border-left:1px solid var(--border2,rgba(0,0,0,.2));}
.tzq-seg button[aria-pressed="true"]{background:var(--ink,#17191c);color:var(--parchment,#fff);}
.tzq-part{border:1px solid var(--border2,rgba(0,0,0,.2));border-radius:16px;background:var(--parchment,#fff);color:var(--ink,#17191c);padding:6px 11px;font:500 13px var(--ui-font,system-ui,sans-serif);cursor:pointer;}
.tzq-part.sel{background:var(--ink,#17191c);color:var(--parchment,#fff);}
.tzq-ayah{display:flex;align-items:center;gap:8px;font-size:14px;}
.tzq-ayah input{width:90px;min-height:40px;border:1px solid var(--border2,rgba(0,0,0,.2));border-radius:8px;background:var(--parchment,#fff);color:var(--ink,#17191c);font:500 16px ui-monospace,'IBM Plex Mono',monospace;padding:4px 10px;}
.tzq-res{display:grid;gap:6px;background:var(--parchment2,#ecece8);border-radius:10px;padding:12px 14px;font-size:14.5px;}
.tzq-big{font:600 28px ui-monospace,'IBM Plex Mono',monospace;}
.tzq-big small{font-size:15px;opacity:.6;}
.tzq-big.good{color:#3f7d4e;}.tzq-big.mid{color:#a8861b;}.tzq-big.far{color:#b8560c;}
.tzq-meter{height:8px;border-radius:4px;background:var(--border,rgba(0,0,0,.12));overflow:hidden;}
.tzq-meter i{display:block;height:100%;background:var(--ink,#17191c);}
.tzq-strip{position:relative;height:18px;border-radius:9px;background:var(--parchment,#fff);border:1px solid var(--border,rgba(0,0,0,.12));}
.tzq-strip .gap{position:absolute;top:7px;height:2px;background:#b8560c;}
.tzq-strip .mk{position:absolute;top:3px;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:var(--ink,#17191c);}
.tzq-strip .mk.ans{border-radius:1px;transform:rotate(45deg);background:#3f7d4e;}
.tzq-stripl{display:flex;justify-content:space-between;font-size:12px;color:var(--ink3,#626973);}
.tzq-stripl .you{color:var(--ink,#17191c);}.tzq-stripl .ans{color:#3f7d4e;}
.tzq-opts{display:grid;gap:8px;}
.tzq-opt{display:flex;align-items:center;gap:12px;text-align:right;background:var(--parchment,#fff);color:var(--ink,#17191c);border:1px solid var(--border2,rgba(0,0,0,.2));border-radius:10px;padding:8px 12px;cursor:pointer;font:inherit;}
.tzq-opt span{flex:1;font-family:'UthmanicHafs','Scheherazade New','Amiri',serif;font-size:clamp(19px,2.4vw,23px);line-height:1.9;}
.tzq-opt small{font:12px ui-monospace,monospace;color:var(--ink3,#626973);}
.tzq-opt:hover:not([tabindex]){border-color:var(--ink,#17191c);}
.tzq-opt.right{box-shadow:inset 0 0 0 2px #3f7d4e;background:color-mix(in srgb,#3f7d4e 8%,var(--parchment,#fff));}
.tzq-opt.wrong{box-shadow:inset 0 0 0 2px #b8560c;}
.tzq-opt.dim{opacity:.55;}
.tzq-passage.tzq-small{font-size:clamp(19px,2.4vw,23px);}
.tzq-q{font-size:1.18em;line-height:1;white-space:nowrap;}
.tzq-u{font-family:'UthmanicHafs','KFGQPC Uthmanic Script HAFS','Amiri Quran','Scheherazade New','Amiri',serif;}
.tzq-sep{font-family:'Amiri','Scheherazade New',serif;color:var(--ink3,#626973);font-size:.8em;}
.tzq-shsheet{position:fixed;inset:0;z-index:1460;display:grid;place-items:center;padding:16px;background:rgba(10,10,10,.6);font-family:var(--ui-font,system-ui,sans-serif);}
.tzq-shbox{background:var(--parchment,#fff);color:var(--ink,#17191c);border-radius:14px;padding:14px;display:grid;gap:12px;width:min(420px,100%);box-shadow:0 20px 50px rgba(0,0,0,.4);}
.tzq-shbox img{width:100%;aspect-ratio:1;border-radius:10px;display:block;}
.tzq-shmsg:empty{display:none;}
.tzq-mpop{position:fixed;inset:0;z-index:5;display:grid;place-items:center;padding:16px;background:rgba(10,10,10,.55);overflow:auto;}
.tzq-bpop{z-index:1450;font-family:var(--ui-font,system-ui,sans-serif);}
.tzq-mpop .tzq-cele{box-sizing:border-box;max-width:560px;width:100%;padding:22px 16px;box-shadow:0 20px 50px rgba(0,0,0,.35);}
.tzq-perf{font:700 34px ui-monospace,'IBM Plex Mono',monospace;}
.tzq-perf small{font-size:16px;color:#3f444b;}
.tzq-celeh2{margin-top:6px;font-size:17px;}
.tzq-bigbadge small{font-size:12px;color:#3f444b;max-width:170px;line-height:1.35;}
.tzq-cacts{justify-content:center;}
.tzq-cacts .tzq-btn{background:#fff;color:#17191c;}
.tzq-cacts2{justify-content:center;align-items:center;gap:10px;background:var(--tzq-goldp,#fdf3d4);border-radius:12px;padding:8px 12px;}
.tzq-msbox{cursor:pointer;}
.tzq-msbox:hover,.tzq-msbox:focus-visible{border-color:var(--tzq-gold);box-shadow:0 0 0 1px var(--tzq-gold);outline:none;}
.tzq-dk{color:#c7cad0;}
.tzq-mslist{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;}
.tzq-mscard{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;background:var(--parchment,#fff);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:12px;padding:12px 14px;}
.tzq-mscard b{display:block;font-size:15px;}
.tzq-mscard small{display:block;font-size:12.5px;color:var(--ink2,#3f444b);line-height:1.35;margin:2px 0;}
.tzq-msi{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:#e0a526;color:#17191c;font:700 15px var(--ui-font,system-ui,sans-serif);font-style:normal;}
.tzq-mscard.locked{opacity:.6;}
.tzq-mscard.locked .tzq-msi{background:var(--tzq-hole);color:var(--ink3,#626973);}
.tzq-cele{text-align:center;background:linear-gradient(135deg,#fdf3d4,#f6e7b8);color:#17191c;border-radius:14px;padding:16px 12px;display:grid;gap:10px;animation:tzqPop .5s cubic-bezier(.2,1.4,.4,1);}
.tzq-celeh{font-size:20px;font-weight:700;}
.tzq-celeb{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;}
.tzq-bigbadge{display:grid;justify-items:center;gap:6px;min-width:110px;}
.tzq-bigbadge i{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:#c9a227;color:#17191c;font:700 18px var(--ui-font,system-ui,sans-serif);font-style:normal;box-shadow:0 0 0 4px #fff,0 6px 16px rgba(0,0,0,.2);animation:tzqSpin 1s ease-out;}
.tzq-bigbadge b{font-size:13px;max-width:140px;}
.tzq-pic{display:grid;place-items:center;width:200px;max-width:100%;aspect-ratio:1;height:auto;box-sizing:border-box;border-radius:12px;border:1px solid var(--border,rgba(0,0,0,.15));background:#f5f5f3;color:#17191c;font-weight:600;}
.tzq-celeb.one .tzq-pic{width:min(340px,70vw,48vh);}
.tzq-celeb.one .tzq-bigbadge{gap:12px;}
@media(max-width:480px){.tzq-celeb:not(.one) .tzq-pic{width:min(200px,38vw);}}
@keyframes tzqPop{0%{transform:scale(.7);opacity:0;}100%{transform:none;opacity:1;}}
@keyframes tzqSpin{0%{transform:rotate(-200deg) scale(.3);}100%{transform:none;}}
.tzq-confetti{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:5;}
.tzq-confetti i{position:absolute;top:-12px;width:9px;height:13px;animation-name:tzqFall;animation-timing-function:cubic-bezier(.3,.6,.5,1);animation-fill-mode:forwards;opacity:.95;}
@keyframes tzqFall{to{transform:translate(var(--dx),105vh) rotate(var(--r));opacity:.8;}}
@media(prefers-reduced-motion:reduce){.tzq-cele,.tzq-bigbadge i{animation:none;}}
.tzq-blank{font-family:var(--ui-font,system-ui,sans-serif);color:var(--tzq-gold,#c9a227);letter-spacing:2px;border-bottom:2px dashed currentColor;padding:0 8px;}
.tzq-ell{font-family:var(--ui-font,system-ui,sans-serif);color:var(--ink3,#626973);}
.tzq-dw{background:color-mix(in srgb,var(--gold,#c9a227) 35%,transparent);color:inherit;border-radius:3px;padding:0 2px;}
.tzq-opt.dim .tzq-dw{background:color-mix(in srgb,#b8560c 22%,transparent);}
.tzq-wait{padding:30px 10px;text-align:center;color:var(--ink2,#3f444b);}
.tzq-sumcard{display:grid;gap:10px;}
.tzq-tbl{width:100%;border-collapse:collapse;font-size:14px;}
.tzq-tbl td{padding:6px;border-bottom:1px solid var(--border,rgba(0,0,0,.12));}
.tzq-tbl td:first-child{width:28px;color:var(--ink3,#626973);}
.tzq-tbl td:last-child{text-align:right;font-family:ui-monospace,'IBM Plex Mono',monospace;}
@media(max-width:520px){.tzq-por,.tzq-wd{display:none!important;}.tzq-top b{font-size:15px;}.tzq-frame{padding:10px 8px 30px;}.tzq-body{padding:10px;}}
@media(hover:none){.tzq-keys,.tzq-btn kbd{display:none;}}
@media print{.tzq-game,.tzq-sheet{display:none!important;}}
/* pz3: the Puzzles home */
.tzq-home{position:fixed;inset:0;z-index:1395;background:var(--parchment,#f5f5f3);display:none;overflow:auto;font-family:var(--ui-font,system-ui,sans-serif);color:var(--ink,#17191c);--tzq-hole:rgba(23,25,28,.08);--tzq-goldp:var(--gold-light,#ece5d5);--tzq-gold:var(--gold,#17191c);--tzq-card:var(--surface,#fff);}
:root[data-tz-mode="dark"] .tzq-home{--tzq-hole:rgba(232,233,234,.09);}
/* pz17: the puzzle colours, for every Puzzles surface (home, rounds, milestones) */
:root{--pz-where:#2f6fb0;--pz-flow:#187a62;--pz-twins:#8a3d74;--pz-ends:#e0a526;--pzb-where:#2f6fb0;--pzb-flow:#187a62;--pzb-twins:#8a3d74;--pzb-ends:#e0a526;--pzt:#fff;--pzt-ends:#17191c;
  --pzp-where:#e6eef8;--pzp-flow:#e3f2ec;--pzp-twins:#f4e7f0;--pzp-ends:#fbf1da;--pzi-where:#2f6fb0;--pzi-flow:#187a62;--pzi-twins:#8a3d74;--pzi-ends:#8a6410;
  --tzq-okc:#1f8a4c;--tzq-okbg:#e5f4ea;--tzq-noc:#c0453a;--tzq-nobg:#fbe9e7;--tzq-midc:#a8761b;}
:root[data-tz-mode="dark"]{--pz-where:#244f80;--pz-flow:#14594a;--pz-twins:#62305a;--pz-ends:#9c7418;--pzb-where:#6aa0dc;--pzb-flow:#46b392;--pzb-twins:#cc7ab3;--pzb-ends:#e0a526;--pzt:#10141c;--pzt-ends:#10141c;
  --pzp-where:#1a2a40;--pzp-flow:#123a2e;--pzp-twins:#33202e;--pzp-ends:#3a3112;--pzi-where:#8fb6e6;--pzi-flow:#5cc4a2;--pzi-twins:#d895c3;--pzi-ends:#e0a526;
  --tzq-okc:#4cc27e;--tzq-okbg:#16301f;--tzq-noc:#e57368;--tzq-nobg:#3d1c1c;--tzq-midc:#e0a526;}
.tzq-c-where,.tzq-c-flow,.tzq-c-twins,.tzq-c-ends{--pz:var(--pz-where);--pzb:var(--pzb-where);--pzt2:var(--pzt);--pzp:var(--pzp-where);--pzi:var(--pzi-where);}
.tzq-c-flow{--pz:var(--pz-flow);--pzb:var(--pzb-flow);--pzp:var(--pzp-flow);--pzi:var(--pzi-flow);}
.tzq-c-twins{--pz:var(--pz-twins);--pzb:var(--pzb-twins);--pzp:var(--pzp-twins);--pzi:var(--pzi-twins);}
.tzq-c-ends{--pz:var(--pz-ends);--pzb:var(--pzb-ends);--pzt2:var(--pzt-ends);--pzp:var(--pzp-ends);--pzi:var(--pzi-ends);}
.tzq-home.open{display:block;}
body.tzq-homeon{overflow:hidden;}
/* pz16: look A. The bar is the app's chrome, with the theme's rule under it */
.tzq-htop{background:var(--chrome,#17191c);border-bottom:3px solid var(--chrome-rule,#17191c);}
.tzq-htop .tzq-topin{max-width:1080px;}
.tzq-logo{flex:none;}
/* pz20: the logo's tiles pop in clockwise */
.tzq-logo.anim .tzq-lt{transform-box:fill-box;transform-origin:center;animation:tzqTile .5s cubic-bezier(.2,1.5,.4,1) both;animation-delay:calc(var(--i) * 90ms + 60ms);}
@keyframes tzqTile{0%{transform:scale(.2) rotate(-25deg);opacity:0;}100%{transform:none;opacity:1;}}
@media(prefers-reduced-motion:reduce){.tzq-logo.anim .tzq-lt{animation:none;}}
.tzq-pill{display:inline-flex;align-items:center;gap:6px;background:var(--chrome-3,#32363c);color:#e8e9ea;border-radius:999px;padding:5px 12px 5px 8px;font-weight:600;font-size:13.5px;white-space:nowrap;}
.tzq-hframe{max-width:1080px;gap:18px;}
.tzq-hpor{max-width:340px;}
.tzq-btn.tzq-dark{background:transparent;color:#e8e9ea;border-color:rgba(255,255,255,.3);}
.tzq-kick{font:600 11.5px ui-monospace,'IBM Plex Mono',monospace;letter-spacing:.12em;text-transform:uppercase;}
.tzq-hero{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:16px;}
@media(max-width:820px){.tzq-hero{grid-template-columns:minmax(0,1fr);}}
.tzq-weekc{background:var(--chrome,#17191c);color:#e8e9ea;border-radius:16px;padding:18px 22px;display:flex;flex-direction:column;gap:6px;}
:root[data-tz-mode="dark"] .tzq-weekc{background:var(--surface,#232529);border:1px solid var(--border,rgba(231,229,223,.12));}
.tzq-weekc .tzq-kick{color:var(--chrome-accent,#e8e9ea);}
.tzq-wtop{display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:space-between;}
.tzq-wbig{font-size:24px;font-weight:700;}
.tzq-wsub{font-size:13.5px;color:#c4c1b9;}
.tzq-week{display:flex;gap:5px;}
.tzq-week i{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;font:500 11px ui-monospace,monospace;background:rgba(255,255,255,.1);color:#c4c1b9;font-style:normal;}
.tzq-week i.on{background:#ff8a3d;color:#17191c;}
.tzq-week i.rest{background:none;box-shadow:inset 0 0 0 1.5px #ff8a3d;color:#e8e9ea;}
.tzq-week i.fut{opacity:.45;}
.tzq-week i.today{box-shadow:0 0 0 2px #e8e9ea;}
.tzq-week i.today.rest{box-shadow:inset 0 0 0 1.5px #ff8a3d,0 0 0 2px #e8e9ea;}
.tzq-nextms{background:var(--tzq-card);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:16px;padding:16px 18px;display:flex;flex-direction:column;gap:8px;cursor:pointer;}
.tzq-nextms:hover,.tzq-nextms:focus-visible{border-color:var(--gold,#17191c);outline:none;box-shadow:0 0 0 1px var(--gold,#17191c);}
.tzq-nextms .tzq-kick{color:var(--ink3,#626973);}
.tzq-nextms b{font-size:17px;}
.tzq-mbar{height:10px;border-radius:5px;background:var(--parchment3,#dcdcd7);overflow:hidden;}
.tzq-mbar i{display:block;height:100%;background:var(--gold,#17191c);border-radius:5px;}
.tzq-games{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;}
@media(max-width:1000px){.tzq-games{grid-template-columns:repeat(2,minmax(0,1fr));}}
@media(max-width:520px){.tzq-games{gap:10px;}}
.tzq-gcard{display:grid;gap:7px;align-content:start;text-align:left;background:var(--tzq-card);color:var(--ink,#17191c);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:16px;padding:0 0 14px;overflow:hidden;font:inherit;cursor:pointer;}
.tzq-gcard>*:not(.tzq-band){margin:0 14px;}
.tzq-band{height:100px;background:var(--pz);display:flex;align-items:center;justify-content:center;margin-bottom:4px;}
.tzq-gcard:hover,.tzq-gcard:focus-within{border-color:var(--pzb);outline:none;box-shadow:0 0 0 1px var(--pzb);}
.tzq-grow{display:flex;align-items:center;gap:8px;}
.tzq-grow h3{margin:0;font-size:15px;}
.tzq-gcard b{font-size:17px;}
.tzq-gdesc{color:var(--ink2,#3f444b);font-size:13px;line-height:1.4;}
.tzq-gbest{font:600 22px ui-monospace,'IBM Plex Mono',monospace;}
.tzq-gbest small{font:500 12px var(--ui-font,system-ui,sans-serif);color:var(--ink3,#626973);}
.tzq-gmeta{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;color:var(--ink3,#626973);}
.tzq-btn.tzq-gplay{justify-self:stretch;justify-content:center;padding:10px 14px;min-height:46px;border-radius:12px;border:0;background:var(--pzb);color:var(--pzt2);font-weight:700;font-size:16px;}   /* pz15: the label centred */
.tzq-gplay:focus-visible{outline:2px solid var(--ink,#17191c);outline-offset:2px;}
.tzq-games{grid-auto-rows:auto;}
.tzq-gcard{grid-row:span 8;grid-template-rows:subgrid;row-gap:8px;}
@supports not (grid-template-rows:subgrid){.tzq-gcard{grid-row:auto;}}
.tzq-gbests{display:flex;gap:14px;flex-wrap:wrap;align-items:baseline;}
.tzq-gbest2{font-size:16px;color:var(--ink2,#3f444b);}
.tzq-wq{display:inline-block;background:var(--gold-light,#ece5d5);color:var(--gold-ink,#17191c);border-radius:10px;padding:1px 8px;font-size:12px;font-weight:600;}
.tzq-range{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
.tzq-rlab{font-weight:600;font-size:15px;}
.tzq-rbox{font:600 15px var(--ui-font,system-ui,sans-serif);color:var(--ink,#17191c);background:var(--tzq-card);border:2px solid var(--gold,#17191c);border-radius:10px;padding:8px 14px;cursor:pointer;max-width:100%;text-align:left;}
.tzq-range.whole .tzq-rbox{background:var(--gold-light,#ece5d5);}
.tzq-rbox:hover,.tzq-rbox:focus-visible{box-shadow:0 0 0 2px var(--gold,#17191c);outline:none;}
.tzq-rnote{flex:1 1 260px;font-size:12.5px;color:var(--ink3,#626973);}
.tzq-gmode{justify-self:start;}
.tzq-gmode button{padding:6px 11px;font-size:12.5px;}
.tzq-spark{display:flex;align-items:flex-end;gap:3px;height:46px;border-bottom:1px solid var(--border,rgba(0,0,0,.15));padding-bottom:1px;}
.tzq-spark i{flex:1;max-width:18px;background:var(--ink3,#626973);border-radius:3px 3px 0 0;min-height:2px;opacity:.5;}
.tzq-spark i.best{background:var(--pzb);opacity:1;}
.tzq-spark.tzq-empty{align-items:center;justify-content:center;font-size:12.5px;color:var(--ink3,#626973);border-bottom-style:dashed;}
@media(max-width:520px){.tzq-band{height:64px;}.tzq-band svg{transform:scale(.7);}.tzq-gdesc,.tzq-spark,.tzq-gmeta{display:none;}.tzq-gcard{grid-row:auto;grid-template-rows:none;}.tzq-gcard b{font-size:15px;}.tzq-gmode button{padding:4px 7px;font-size:11.5px;}.tzq-gbest small{display:block;}.tzq-gbest{font-size:16px;}.tzq-wbig{font-size:20px;}.tzq-pill{font-size:12.5px;}}
.tzq-hcols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:12px;align-items:start;}
@media(max-width:820px){.tzq-hcols{grid-template-columns:minmax(0,1fr);}}
.tzq-hcard{background:var(--tzq-card);border-radius:16px;border:1px solid var(--border,rgba(0,0,0,.12));border-radius:12px;padding:14px;display:grid;gap:10px;min-width:0;}
.tzq-badges{display:flex;gap:8px;flex-wrap:wrap;}
.tzq-badge{display:flex;align-items:center;gap:8px;background:var(--tzq-card);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:22px;padding:4px 12px 4px 5px;font-size:13px;}
.tzq-badge i{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--gold-light,#ece5d5);color:var(--gold-ink,#17191c);font-style:normal;font-size:11.5px;font-weight:600;}
.tzq-badge.locked{opacity:.5;}
.tzq-badge.locked i{background:var(--tzq-hole);color:var(--ink3,#626973);}
.tzq-tblw{overflow-x:auto;}
.tzq-rtbl th{text-align:left;font-weight:500;color:var(--ink3,#626973);font-size:12.5px;padding:5px 6px;border-bottom:1px solid var(--border,rgba(0,0,0,.12));}
.tzq-rtbl th.n,.tzq-rtbl td.n{text-align:right;}
.tzq-rtbl td{white-space:nowrap;}.tzq-rtbl td:nth-child(3){white-space:normal;}
.tzq-rtbl td:first-child{width:auto;color:inherit;}
.tzq-rtbl small{color:var(--ink3,#626973);}
@media(max-width:520px){.tzq-hpor{max-width:150px;}.tzq-rtbl th:nth-child(3),.tzq-rtbl td:nth-child(3){display:none;}.tzq-week i{width:22px;height:22px;}}
@media print{.tzq-home{display:none!important;}}

/* ═══ pz17: the puzzles in look A ═══ */
.tzq-game{background:var(--parchment,#f5f5f3);}
.tzq-gtop{border-bottom:4px solid var(--pzb,var(--chrome-rule,#17191c));padding:10px 16px;}
.tzq-gtop .tzq-topin{max-width:1000px;gap:10px;}
.tzq-gchip{background:var(--pzb);color:var(--pzt2);border-radius:9px;padding:5px 12px;font-size:15px;white-space:nowrap;}
.tzq-gtop .tzq-pill{background:var(--chrome-3,#32363c);color:#e8e9ea;border-radius:999px;}
.tzq-gtop .tzq-por{background:none;color:#c4c1b9;padding-left:2px;}
.tzq-run{font-weight:600;}
.tzq-gscore{font:600 17px ui-monospace,'IBM Plex Mono',monospace;white-space:nowrap;}
.tzq-gscore small{font-size:12px;color:#9c9890;}
.tzq-gtop .tzq-x{border:1px solid #55585e;border-radius:8px;min-width:36px;min-height:36px;font-size:15px;}
.tzq-game .tzq-frame{max-width:1000px;padding:20px 20px 48px;gap:16px;}
.tzq-pips{display:flex;align-items:center;gap:12px;flex-wrap:wrap;}
.tzq-pipr{display:flex;gap:6px;flex-wrap:wrap;}
.tzq-pips i{width:30px;height:30px;border-radius:9px;background:var(--parchment3,#dcdcd7);opacity:.6;display:grid;place-items:center;font:700 13px var(--ui-font,system-ui,sans-serif);font-style:normal;}
.tzq-pips i.ok{background:var(--pzb);color:var(--pzt2);opacity:1;animation:tzqPip .35s cubic-bezier(.2,1.5,.4,1);}
.tzq-pips i.no{background:var(--parchment3,#dcdcd7);color:var(--ink2,#3f444b);opacity:1;}
.tzq-pips i.cur{background:none;opacity:1;box-shadow:inset 0 0 0 2.5px var(--pzb);color:var(--pzi);}
@keyframes tzqPip{0%{transform:scale(.4);}100%{transform:none;}}
.tzq-game .tzq-body{background:none;padding:0;gap:16px;border-radius:0;}
.tzq-game .tzq-step{font:600 12px ui-monospace,'IBM Plex Mono',monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--pzi);margin-bottom:-6px;}
.tzq-game .tzq-passage{background:var(--surface,#fff);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:18px;padding:20px 26px;font-size:clamp(24px,3.2vw,32px);text-align:center;}
.tzq-game .tzq-passage.tzq-small{font-size:clamp(20px,2.6vw,25px);}
.tzq-game .tzq-opts{gap:12px;}
@media(min-width:820px){.tzq-c-flow .tzq-opts,.tzq-c-ends .tzq-opts{grid-template-columns:1fr 1fr;}}
.tzq-game .tzq-opt{background:var(--surface,#fff);border:2px solid var(--border2,rgba(0,0,0,.18));border-radius:16px;padding:12px 16px;min-height:72px;gap:14px;transition:transform .12s,border-color .12s;}
.tzq-game .tzq-opt:hover:not([tabindex]){border-color:var(--pzb);transform:translateY(-1px);}
.tzq-game .tzq-opt .tzq-k{flex:none;width:34px;height:34px;border:0;border-radius:10px;padding:0;display:grid;place-items:center;background:var(--pzp);color:var(--pzi);font:700 14px var(--ui-font,system-ui,sans-serif);opacity:1;}
.tzq-game .tzq-opt.right{border-color:var(--tzq-okc);background:var(--tzq-okbg);box-shadow:none;animation:tzqRight .4s cubic-bezier(.2,1.5,.4,1);}
.tzq-game .tzq-opt.right .tzq-k{background:var(--tzq-okc);color:#fff;}
.tzq-game .tzq-opt.wrong{border-color:var(--tzq-noc);background:var(--tzq-nobg);box-shadow:none;animation:tzqShake .35s;}
.tzq-game .tzq-opt.wrong .tzq-k{background:var(--tzq-noc);color:#fff;}
.tzq-game .tzq-opt.dim{opacity:.5;}
.tzq-game .tzq-opt.dim .tzq-k{background:var(--parchment3,#dcdcd7);color:var(--ink3,#626973);}
@keyframes tzqRight{0%{transform:scale(.97);}60%{transform:scale(1.02);}100%{transform:none;}}
@keyframes tzqShake{0%,100%{transform:none;}25%{transform:translateX(-5px);}75%{transform:translateX(5px);}}
.tzq-game .tzq-res{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;background:var(--surface,#fff);border:1px solid var(--border,rgba(0,0,0,.12));border-left:6px solid var(--tzq-midc);border-radius:14px;padding:12px 16px;animation:tzqUp .3s ease-out;}
.tzq-game .tzq-res>div{flex:1 1 100%;}
.tzq-game .tzq-res.ok{border-left-color:var(--tzq-okc);}.tzq-game .tzq-res.no{border-left-color:var(--tzq-noc);}
.tzq-game .tzq-big{font:700 22px var(--ui-font,system-ui,sans-serif);}
.tzq-game .tzq-big.good{color:var(--tzq-okc);}.tzq-game .tzq-big.far{color:var(--tzq-noc);}.tzq-game .tzq-big.mid{color:var(--tzq-midc);}
.tzq-c-where .tzq-res .tzq-big{font-family:ui-monospace,'IBM Plex Mono',monospace;font-size:26px;}
.tzq-ptchip{background:var(--tzq-okc);color:#fff;border-radius:999px;padding:3px 11px;font:700 13px var(--ui-font,system-ui,sans-serif);animation:tzqFloat .6s cubic-bezier(.2,1.5,.4,1);}
@keyframes tzqUp{0%{transform:translateY(8px);opacity:0;}100%{transform:none;opacity:1;}}
@keyframes tzqFloat{0%{transform:translateY(10px) scale(.6);opacity:0;}100%{transform:none;opacity:1;}}
.tzq-game .tzq-meter i{background:var(--pzb);}
.tzq-game .tzq-btn.tzq-pri{background:var(--pzb);color:var(--pzt2);border-color:var(--pzb);border-radius:12px;min-height:46px;padding:8px 20px;font-weight:700;font-size:15px;}
.tzq-game .tzq-btn{border-radius:10px;}
.tzq-game .tzq-map{background:var(--surface,#fff);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:18px;padding:14px;gap:6px;}
.tzq-game .tzq-jz{border-radius:9px;aspect-ratio:auto;height:42px;}
.tzq-game .tzq-jz.cur{background:var(--pzb);color:var(--pzt2);border-color:var(--pzb);outline:none;}
.tzq-game .tzq-more{background:var(--surface,#fff);border:1px solid var(--border,rgba(0,0,0,.12));border-top:4px solid var(--pzb);border-radius:18px;padding:14px;}
.tzq-game .tzq-pghead{color:var(--pzi);font-weight:600;}
.tzq-game .tzq-pg{border-radius:9px;}
.tzq-game .tzq-pg.sel,.tzq-game .tzq-part.sel{background:var(--pzb);color:var(--pzt2);border-color:var(--pzb);}
.tzq-game .tzq-pg.ans,.tzq-game .tzq-part.ans{box-shadow:inset 0 0 0 2.5px var(--tzq-okc);}
.tzq-game .tzq-blank{color:var(--pzb);}
.tzq-game .tzq-wait{background:var(--surface,#fff);border-radius:18px;border:1px solid var(--border,rgba(0,0,0,.12));}
/* round end */
.tzq-sumcard{background:var(--surface,#fff);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:20px;padding:22px 24px;justify-items:center;text-align:center;gap:14px;}
.tzq-sumcard .tzq-note{max-width:560px;}
.tzq-sumcard .tzq-tbl{text-align:left;}
.tzq-sumcard .tzq-acts{justify-self:stretch;}
.tzq-ring{position:relative;width:170px;height:170px;}
.tzq-ring svg{width:100%;height:100%;transform:rotate(-90deg);}
.tzq-ring circle{fill:none;stroke-width:13;}
.tzq-ring .bg{stroke:var(--parchment3,#dcdcd7);}
.tzq-ring .fg{stroke:var(--pzb);stroke-linecap:round;stroke-dashoffset:var(--off);animation:tzqRing 1.1s cubic-bezier(.3,.7,.3,1);}
@keyframes tzqRing{from{stroke-dashoffset:var(--full);}}
.tzq-ring>div{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;}
.tzq-ring b{font:700 30px ui-monospace,'IBM Plex Mono',monospace;}
.tzq-ring small{font-size:12.5px;color:var(--ink3,#626973);}
.tzq-schips{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;}
.tzq-schip{background:var(--pzp);color:var(--pzi);border-radius:999px;padding:5px 12px;font-weight:600;font-size:13px;}
.tzq-schip2{background:color-mix(in srgb,#ff8a3d 18%,transparent);color:#b3541a;}
:root[data-tz-mode="dark"] .tzq-schip2{color:#ffad75;}
.tzq-schip3{background:var(--ink,#17191c);color:var(--parchment,#fff);}
/* the celebration */
.tzq-cele{background:var(--surface,#fff);color:var(--ink,#17191c);border-radius:20px;}
.tzq-cacts .tzq-btn{background:var(--surface,#fff);color:var(--ink,#17191c);}
.tzq-cacts2{background:var(--pzp);}
.tzq-perf small,.tzq-bigbadge small{color:var(--ink3,#626973);}
.tzq-bigbadge i{background:var(--mk);color:var(--mkt);box-shadow:0 0 0 4px var(--surface,#fff),0 0 0 7px var(--mk),0 8px 20px rgba(0,0,0,.2);}
.tzq-bigbadge .tzq-btn.tzq-pri{background:var(--mk);color:var(--mkt);border-color:var(--mk);}
/* milestone colours */
.tzq-mk-acc{--mk:var(--ink,#17191c);--mkt:var(--parchment,#fff);}
.tzq-mk-streak{--mk:#ff8a3d;--mkt:#17191c;}
.tzq-mk-where{--mk:var(--pzb-where);--mkt:var(--pzt);}.tzq-mk-flow{--mk:var(--pzb-flow);--mkt:var(--pzt);}
.tzq-mk-twins{--mk:var(--pzb-twins);--mkt:var(--pzt);}.tzq-mk-ends{--mk:var(--pzb-ends);--mkt:var(--pzt-ends);}
.tzq-msbox .tzq-mbar i{background:var(--gold,#17191c);}
.tzq-badges{display:flex;flex-wrap:wrap;gap:12px 4px;}
.tzq-badge{flex-direction:column;width:78px;background:none;border:0;padding:0;gap:6px;text-align:center;font-size:11px;line-height:1.25;color:var(--ink2,#3f444b);}
.tzq-badge i{width:40px;height:40px;background:var(--mk);color:var(--mkt);font-size:13px;box-shadow:0 0 0 3px var(--tzq-card),0 0 0 5px var(--mk);margin-top:5px;}
.tzq-badge.locked{opacity:1;color:var(--ink3,#626973);}
.tzq-badge.locked i{background:none;box-shadow:none;border:2px dashed var(--ink3,#626973);color:var(--ink3,#626973);opacity:.8;}
/* recent rounds */
.tzq-rlist{display:grid;}
.tzq-rrow{display:grid;grid-template-columns:112px minmax(0,1fr) 140px;gap:12px;align-items:center;padding:9px 0;border-top:1px solid var(--border,rgba(0,0,0,.12));}
.tzq-rwhen{font-size:12.5px;color:var(--ink3,#626973);}
.tzq-rname{display:flex;align-items:center;gap:7px;flex-wrap:wrap;min-width:0;font-size:14px;}
.tzq-rname>i{width:10px;height:10px;border-radius:3px;background:var(--pzb);flex:none;}
.tzq-rname small{color:var(--ink3,#626973);}
.tzq-unf{border:1px solid var(--border,rgba(0,0,0,.12));border-radius:999px;padding:0 7px;}
.tzq-rpor{flex-basis:100%;font-size:12px;color:var(--ink3,#626973);padding-left:17px;}
.tzq-rsc{display:grid;gap:4px;justify-items:end;}
.tzq-rsc b{font:600 14px ui-monospace,'IBM Plex Mono',monospace;}
.tzq-rbar{width:100%;height:5px;border-radius:3px;background:var(--parchment3,#dcdcd7);overflow:hidden;}
.tzq-rbar i{display:block;height:100%;background:var(--pzb);}
.tzq-rrow.part .tzq-rsc b{color:var(--ink3,#626973);}.tzq-rrow.part .tzq-rbar i{opacity:.45;}
@media(max-width:520px){.tzq-rrow{grid-template-columns:minmax(0,1fr) 96px;}.tzq-rwhen{grid-column:1/-1;margin-bottom:-6px;}}
/* the milestones page */
.tzq-mslist{grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;}
@media(max-width:900px){.tzq-mslist{grid-template-columns:repeat(2,minmax(0,1fr));}}
@media(max-width:600px){.tzq-mslist{grid-template-columns:minmax(0,1fr);}}
.tzq-mscard{display:flex;flex-direction:column;gap:12px;align-items:stretch;background:var(--tzq-card,var(--surface,#fff));border:1px solid var(--border,rgba(0,0,0,.12));border-top:6px solid var(--mk);border-radius:16px;padding:14px 16px;min-width:0;}
.tzq-mscard.locked{opacity:1;background:transparent;border-top-color:var(--parchment3,#dcdcd7);}
.tzq-mstop{display:flex;gap:14px;align-items:flex-start;flex:1;}
.tzq-mstop>div{min-width:0;}
.tzq-mscard .tzq-msi{flex:none;width:50px;height:50px;background:var(--mk);color:var(--mkt);box-shadow:0 0 0 3px var(--tzq-card,#fff),0 0 0 5px var(--mk);margin:5px;}
.tzq-mscard.locked .tzq-msi{background:none;box-shadow:none;border:2px dashed var(--ink3,#626973);color:var(--ink3,#626973);}
.tzq-mscard.locked b{color:var(--ink2,#3f444b);}
.tzq-msfoot{display:flex;align-items:center;gap:10px;}
.tzq-msfoot .tzq-mbar{flex:1;height:7px;}
.tzq-mscard .tzq-mbar i{background:var(--mk);}
.tzq-mono{font-family:ui-monospace,'IBM Plex Mono',monospace;}
.tzq-badge i,.tzq-msi,.tzq-bigbadge i{font-family:var(--ui-font,system-ui),'Amiri','Scheherazade New','Noto Naskh Arabic',serif;}
.tzq-msshare{background:var(--mk)!important;color:var(--mkt)!important;border-color:var(--mk)!important;font-weight:700;}
@media(max-width:520px){.tzq-gtop{padding:8px 10px;}.tzq-gchip{font-size:13.5px;padding:4px 9px;}.tzq-gscore small{display:none;}.tzq-game .tzq-frame{padding:12px 10px 36px;gap:12px;}.tzq-pips i{width:22px;height:22px;border-radius:6px;font-size:11px;}.tzq-pipr{gap:4px;}.tzq-game .tzq-passage{padding:14px 14px;}.tzq-game .tzq-opt{min-height:58px;padding:10px 12px;}.tzq-game .tzq-map{grid-template-columns:repeat(6,1fr);padding:10px;}.tzq-ring{width:140px;height:140px;}}


/* pz18: Recent rounds as tall as Milestones, scrolling inside; the rounds page */
.tzq-hcols{align-items:stretch;}
.tzq-rcard{display:flex;flex-direction:column;min-height:0;}
.tzq-rscroll{flex:1 1 0;min-height:200px;contain:size;overflow-y:auto;overscroll-behavior:contain;margin-right:-8px;padding-right:8px;scrollbar-width:thin;}
@media(max-width:820px){.tzq-rscroll{flex:none;height:340px;}}
.tzq-rscroll .tzq-rrow:first-child,.tzq-rday .tzq-rrow:first-child{border-top:0;}
.tzq-rfilt{display:flex;gap:8px;flex-wrap:wrap;}
.tzq-rf{display:inline-flex;align-items:center;gap:7px;background:var(--tzq-card,#fff);color:var(--ink,#17191c);border:1px solid var(--border2,rgba(0,0,0,.2));border-radius:999px;padding:7px 14px;font:600 13.5px var(--ui-font,system-ui,sans-serif);cursor:pointer;}
.tzq-rf i{width:10px;height:10px;border-radius:3px;background:var(--pzb);}
.tzq-rf[aria-pressed="true"]{background:var(--ink,#17191c);color:var(--parchment,#fff);border-color:var(--ink,#17191c);}
.tzq-rf.tzq-c-where[aria-pressed="true"],.tzq-rf.tzq-c-flow[aria-pressed="true"],.tzq-rf.tzq-c-twins[aria-pressed="true"],.tzq-rf.tzq-c-ends[aria-pressed="true"]{background:var(--pzb);color:var(--pzt2);border-color:var(--pzb);}
.tzq-rf.tzq-c-where[aria-pressed="true"] i,.tzq-rf.tzq-c-flow[aria-pressed="true"] i,.tzq-rf.tzq-c-twins[aria-pressed="true"] i,.tzq-rf.tzq-c-ends[aria-pressed="true"] i{background:var(--pzt2);}
.tzq-rdays{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start;}
@media(max-width:900px){.tzq-rdays{grid-template-columns:minmax(0,1fr);}}
.tzq-rday .tzq-rrow{grid-template-columns:48px minmax(0,1fr) 120px;}
@media(max-width:520px){.tzq-rday .tzq-rrow{grid-template-columns:minmax(0,1fr) 96px;}}
@media(prefers-reduced-motion:reduce){.tzq-pips i.ok,.tzq-game .tzq-opt.right,.tzq-game .tzq-opt.wrong,.tzq-game .tzq-res,.tzq-ptchip,.tzq-ring .fg{animation:none;}}

/* pz19: one bar everywhere */
.tzq-tb{height:34px;padding:0 12px;border-radius:7px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#e8e9ea;font:500 13px var(--ui-font,system-ui,sans-serif);cursor:pointer;margin-left:6px;white-space:nowrap;}
.tzq-tb:hover{background:rgba(255,255,255,.1);}
.tzq-tbav{width:34px;min-width:34px;padding:0;border-radius:50%;font-weight:700;}
.tzq-hgear,.tzq-tbx{width:36px;padding:0;font-size:16px;line-height:1;}
@media(max-width:430px){.tzq-pilt{display:none;}.tzq-htop .tzq-topin>b{font-size:0;}.tzq-htop .tzq-topin>b::after{content:'Puzzles';font-size:15px;}}
/* pz19: achievements */
.tzq-achh{margin-top:16px;}
.tzq-achs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}
.tzq-rscroll{align-content:start;}
.tzq-ach{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:8px;align-items:center;border:1px solid var(--border,rgba(0,0,0,.12));border-left:5px solid var(--pzb);border-radius:10px;padding:6px 9px;min-width:0;}
.tzq-ach i{grid-row:1/3;font-style:normal;color:var(--pzb);font-size:20px;line-height:1;}
.tzq-ach b{font:700 15px ui-monospace,'IBM Plex Mono',monospace;color:var(--ink,#17191c);}
.tzq-ach small{font-size:11px;color:var(--ink3,#626973);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.tzq-ach.none{border-left-color:var(--parchment3,#dcdcd7);}.tzq-ach.none i,.tzq-ach.none b{color:var(--ink3,#626973);}
.tzq-achn{margin-left:auto;font:700 20px ui-monospace,'IBM Plex Mono',monospace;color:var(--ink,#17191c);}
.tzq-msh{font-size:17px;margin:8px 0 0;display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;color:var(--ink,#17191c);}
.tzq-msh .tzq-note{font-weight:400;font-size:13px;}
.tzq-celek{font:600 12px ui-monospace,'IBM Plex Mono',monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--ink3,#626973);}
/* pz19: Spot the Spot, the reveal */
.tzq-game .tzq-res{position:relative;}
.tzq-vrow{display:flex;}
.tzq-verdict{font:800 14px var(--ui-font,system-ui,sans-serif);letter-spacing:.1em;text-transform:uppercase;}
.tzq-verdict.good{color:var(--tzq-okc,#3f7d4e);}.tzq-verdict.mid{color:var(--tzq-midc,#a8861b);}.tzq-verdict.far{color:var(--tzq-noc,#b8560c);}
.tzq-res.exact .tzq-verdict{font-size:20px;border:3px solid currentColor;border-radius:8px;padding:1px 10px;transform:rotate(-3deg);}
.tzq-wanim .tzq-verdict{display:inline-block;animation:tzqVerdict .5s cubic-bezier(.2,1.6,.4,1) both;}
.tzq-wanim.exact .tzq-verdict{animation:tzqStamp .6s cubic-bezier(.2,1.4,.4,1) both;}
.tzq-wanim .tzq-meter i{animation:tzqMeter .9s cubic-bezier(.2,.8,.2,1) .25s both;}
.tzq-wanim .tzq-strip .mk.you{animation:tzqDrop .4s cubic-bezier(.2,1.5,.4,1) .3s both;}
.tzq-wanim .tzq-strip .mk.ans{animation:tzqDropD .45s cubic-bezier(.2,1.5,.4,1) .7s both;}
.tzq-wanim .tzq-strip .gap{transform-origin:left center;animation:tzqGrow .45s ease-out 1.05s both;}
.tzq-pg.ans.pulse,.tzq-part.ans.pulse{animation:tzqPulse .9s ease-out .6s 3;}
.tzq-pg.miss{animation:tzqShake .35s .1s;}
@keyframes tzqVerdict{0%{transform:scale(.3);opacity:0;}100%{transform:none;opacity:1;}}
@keyframes tzqStamp{0%{transform:scale(2.8) rotate(-14deg);opacity:0;}60%{transform:scale(.92) rotate(-2deg);opacity:1;}100%{transform:rotate(-3deg);}}
@keyframes tzqMeter{from{width:0;}}
@keyframes tzqDrop{0%{transform:translateY(-20px);opacity:0;}100%{transform:none;opacity:1;}}
@keyframes tzqDropD{0%{transform:translateY(-20px) rotate(45deg);opacity:0;}100%{transform:rotate(45deg);opacity:1;}}
@keyframes tzqGrow{from{transform:scaleX(0);}}
@keyframes tzqPulse{0%{box-shadow:0 0 0 0 var(--tzq-okc,#3f7d4e);}100%{box-shadow:0 0 0 12px rgba(0,0,0,0);}}
.tzq-burst{position:absolute;left:70px;top:22px;width:0;height:0;pointer-events:none;z-index:3;}
.tzq-burst i{position:absolute;width:8px;height:8px;animation:tzqBurst 1s cubic-bezier(.1,.7,.3,1) both;}
@keyframes tzqBurst{0%{transform:translate(0,0) scale(.4);opacity:1;}100%{transform:translate(var(--x),var(--y)) scale(1) rotate(220deg);opacity:0;}}
@media(prefers-reduced-motion:reduce){.tzq-wanim .tzq-verdict,.tzq-wanim .tzq-meter i,.tzq-wanim .tzq-strip .mk,.tzq-wanim .tzq-strip .gap,.tzq-pg.ans.pulse,.tzq-part.ans.pulse,.tzq-pg.miss{animation:none;}}
/* pz24 */
.tzq-ask1{background:var(--pzp);border-radius:8px;padding:2px 8px;-webkit-box-decoration-break:clone;box-decoration-break:clone;}
.tzq-after{color:var(--ink3,#626973);}
.tzq-askn{font-size:14px;margin-bottom:-6px;}
.tzq-askn b{color:var(--pzi);}
/* pz27 */
:root{--pz-blitz:#c2461c;--pzb-blitz:#c2461c;--pzp-blitz:#fbe7df;--pzi-blitz:#b03e17;--pz-arcade:#4a43a8;--pzb-arcade:#4a43a8;--pzp-arcade:#e8e7f7;--pzi-arcade:#4a43a8;}
:root[data-tz-mode="dark"]{--pz-blitz:#8a3215;--pzb-blitz:#f08a5f;--pzp-blitz:#3b2018;--pzi-blitz:#f2a07c;--pz-arcade:#37327e;--pzb-arcade:#a29cf0;--pzp-arcade:#25234a;--pzi-arcade:#b3aef4;}
.tzq-c-blitz{--pz:var(--pz-blitz);--pzb:var(--pzb-blitz);--pzt2:var(--pzt);--pzp:var(--pzp-blitz);--pzi:var(--pzi-blitz);}
.tzq-c-arcade{--pz:var(--pz-arcade);--pzb:var(--pzb-arcade);--pzt2:var(--pzt);--pzp:var(--pzp-arcade);--pzi:var(--pzi-arcade);}
.tzq-modew{display:grid;gap:6px;justify-items:center;width:100%;font-weight:600;font-size:14px;color:var(--ink2,#3f444b);}
.tzq-modes{font-weight:400;display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:14px;background:var(--parchment3,#dcdcd7);max-width:560px;width:100%;box-sizing:border-box;}
.tzq-modes button{display:grid;gap:1px;border:0;border-radius:11px;background:transparent;color:var(--ink2,#3f444b);padding:8px 14px;min-height:48px;text-align:left;font:inherit;cursor:pointer;align-content:center;}
.tzq-modes b{font-size:15.5px;}.tzq-modes small{font-size:12px;opacity:.85;line-height:1.3;}
.tzq-modes button[aria-pressed="true"]{background:var(--surface,#fff);color:var(--ink,#17191c);box-shadow:0 1px 4px rgba(0,0,0,.16);}
.tzq-modes button:focus-visible{outline:2px solid var(--ink,#17191c);outline-offset:1px;}
.tzq-snd{display:inline-grid;place-items:center;}
.tzq-snd[aria-pressed="false"]{opacity:.7;}
.tzq-tb.tzq-snd{width:36px;padding:0;}
.tzq-rn{display:block;color:var(--ink3,#626973);font-size:12px;}
/* pz23 */
.tzq-gshort{display:none;color:var(--ink2,#3f444b);font-size:12.5px;line-height:1.35;}
@media(max-width:520px){.tzq-gshort{display:block;}.tzq-gbest.none{display:none;}.tzq-ring b{font-size:24px;}}
.tzq-shead{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:34px;}
.tzq-shead .tzq-btn{text-transform:none;letter-spacing:0;flex:none;}
.tzq-pg.out{opacity:.35;cursor:default;border-style:dashed;}
.tzq-ptrun{background:#ff8a3d;color:#17191c;animation-delay:.15s;animation-fill-mode:both;}
.tzq-cacts2b{justify-content:center;margin-top:14px;}
.tzq-first .tzq-card{width:min(460px,100%);}
.tzq-first .tzq-head b{font-size:18px;}
.tzq-fopts{display:grid;gap:8px;}
.tzq-fopt{display:grid;gap:2px;text-align:left;background:var(--surface,#fff);color:var(--ink,#17191c);border:2px solid var(--border2,rgba(0,0,0,.18));border-radius:12px;padding:11px 14px;font:inherit;cursor:pointer;}
.tzq-fopt b{font-size:15.5px;}.tzq-fopt small{font-size:12.5px;color:var(--ink3,#626973);}
.tzq-fopt:hover,.tzq-fopt:focus-visible{border-color:var(--pzb);outline:none;}
.tzq-back{position:fixed;z-index:900;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom,0px));display:flex;max-width:calc(100vw - 24px);background:var(--pzb);color:var(--pzt2);border-radius:999px;box-shadow:0 6px 22px rgba(0,0,0,.35);font-family:var(--ui-font,system-ui,sans-serif);overflow:hidden;}
.tzq-back button{background:none;border:0;color:inherit;font:700 14px var(--ui-font,system-ui,sans-serif);min-height:44px;padding:0 6px 0 16px;cursor:pointer;white-space:nowrap;}
.tzq-back small{font-weight:500;font-size:12.5px;margin-left:4px;}
.tzq-back button[data-b="x"]{padding:0 16px 0 10px;}
.tzq-back button:focus-visible{outline:2px solid currentColor;outline-offset:-4px;border-radius:999px;}
@media print{.tzq-back{display:none!important;}}
`;
  document.head.appendChild(st);
}

let wired = false;
function init(c) {
  cfg = Object.assign(cfg, c || {});
  settle();
  if (window.TehfizSounds) TehfizSounds.use(() => soundOn() && (isOpen() || homeOn));   // pz27
  if (wired) return; wired = true;
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('online', flush);   // pz22
  setTimeout(flush, 4000);
  document.addEventListener('visibilitychange', onVisible);   // pz25
}

window.TehfizPuzzles = {
  /* pz27: tehfiz-compete.js. f(kit) gives back what CP is asked for here: next, pick, result, acts, draw, click,
     key, entry, stop, home, homeClick, play, warm, turn, sky, badges, look. */
  plug: (f) => {
    CP = f({ E, $, fmt, sfx, sndBtn, sname, juzOfPage, pageOfAbs, stripHtml, lessMotion, shuffle, spark, tOf, isCh, longDate, confetti, isOpen, mount, draw, close, celeHtml, popOn, saveNew, shareCard, badgePop, popRoom, bestOf, geoOf, makeKind, verse, home, redrawHome, dropPaused, showResult, injectCss, newHere, savePrefs, codeNow, player,
      KINDS, COMP, CHOICE, whereReady, absVerse, whole: () => ({ a: 1, b: 6236, only: null, label: 'Whole Quran' }), portionVerses, call,
      questionHtml: () => (G.kind === 'where' ? whereHtml() : G.kind === 'flow' ? flowHtml() : G.kind === 'ends' ? endsHtml() : twinsHtml()),
      prefs: () => prefs, app: () => cfg.app, game: () => G, setGame: (g) => { G = g; } });
    if (homeOn && !isOpen()) redrawHome();
  },
  init, start, close, isOpen, pickPortion, pickOpen, home, redrawHome, closeHome, homeOpen, toggle,
  portionOfJuz: (j) => {   // the memorised part of a juz (all of it when nothing there is memorised or there is no map)
    const m = mapStr(), hs = juzHalves(j), mem = m ? hs.filter((h) => m[h] !== '-') : [];
    const sel = new Set(mem.length ? mem : hs);
    return toRange(sel, [], 'Juz ' + j + (mem.length && mem.length < hs.length ? ' · memorised part' : ''));
  },
  hasMap: () => !!mapStr(),
  setRange: (r) => { setPortion(r); redrawHome(); },   // pz14: the standalone app sets the range (after My memorised juz)
  defaultPortion: () => { const m = mapStr(); return m ? toRange(quickSet('mem', m), [], 'All memorised') : null; },
  kinds: () => Object.keys(KINDS),
  rounds: (kind) => logAll().filter((x) => x.kind === kind && x.full && !isCh(x)),   // pz27
  best: bestOf,
  sync: () => syncRounds(true),   // pz26
  portion: () => { settle(); return prefs.portion || {}; },   // pz26: the range they chose, if they did
  _times: () => G && G.items.map((i) => i.ms),   // for tests
  version: VERSION,
  _twins: (m) => { TW = m; },   // for tests
  logo: (size, anim) => logoSvg(size || 26, anim),   // pz20: the Puzzles logo as SVG markup
  _range: () => homeR && { a: homeR.a, b: homeR.b, n: homeR.only ? homeR.only.size : homeR.b - homeR.a + 1, label: homeR.label },   // for tests
  _card: (o) => cardBlob(o).then((b) => new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); })),   // for tests
  _state: () => G && { kind: G.kind, n: G.n, score: G.score, done: !!G.done, busy: G.busy, cur: G.cur && { v: G.cur.v && { s: G.cur.v.s, a: G.cur.v.a, page: G.cur.v.page, line: G.cur.v.line }, done: G.cur.done, res: G.cur.res, cue: G.cur.cue && G.cur.cue.abs, nxt: G.cur.nxt && G.cur.nxt.abs, answer: G.cur.answer && G.cur.answer.abs, none: G.cur.none, opts: G.cur.opts && G.cur.opts.map((o) => o.abs), error: G.cur.error } },   // for tests
};
})();
