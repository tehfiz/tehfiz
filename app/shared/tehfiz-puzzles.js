/* ═══════════════════════════════════════════════════════════════════════════
   tehfiz-puzzles.js — TehfizPuzzles — pz1 (15 Dec 2026)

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
   so scores, streaks and best rounds can be worked out later from it.

   Self-contained: namespace window.TehfizPuzzles, CSS prefix .tzq-, keys
   tehfiz_puzzle_*. Reads AYAH_COUNTS, SURAH_NAMES, JUZ_PAGES,
   PAGE_FIRST_VERSE_ABS, absVerse, verseFromAbs, keyAbs, juzForVerse from
   tehfiz-shared.js and TehfizMap (halfKeys) when the map module is loaded.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const VERSION = 'pz13';
const K_LOG = 'tehfiz_puzzle_log';     // [{at, app, who, kind, mode, label, n, score, max, items:[{ref, guess, pts, hint}]}]
const K_PREF = 'tehfiz_puzzle_prefs';  // {mode, portion:{a, b, only:[...]|null, label}}
const LOG_MAX = 1000, ITEMS_KEEP = 200;   // pz3: a longer history; answers kept for the latest 200 rounds
const HALVES = 1208, PAGES = 604;
const SPOT_N = 5, FLOW_N = 10, TWIN_N = 10, MAXP = 5000, DECAY = 20;
/* pz7: every puzzle round is out of 25,000 (Emad, 15 Dec). Catch the Flow and
   Twin Twisters: 2,000 a right answer, plus 500 × the longest run of right
   answers in a row (10 in a row = 20,000 + 5,000). */
const ROUND_MAX = 25000, PER_RIGHT = 2000, PER_RUN = 500;
const choiceScore = (right, run) => right * PER_RIGHT + run * PER_RUN;
const TWINS_URL = '/app/shared/data/twins.json?v=tw1';

let cfg = { app: 'viewer', mapPages: null, who: null, goVerse: null, pickRange: null, onClose: null };
let prefs = (() => { try { return Object.assign({ mode: 'page' }, JSON.parse(localStorage.getItem(K_PREF) || '{}')); } catch (e) { return { mode: 'page' }; } })();
const savePrefs = () => { try { localStorage.setItem(K_PREF, JSON.stringify(prefs)); } catch (e) { /* private mode */ } };

const E = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const $ = (id) => document.getElementById(id);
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
function toRange(sel, extra, label) {
  if (sel.size === HALVES) return { a: 1, b: 6236, only: null, label: 'Whole Quran' };
  const only = new Set();
  [...sel].sort((x, y) => x - y).forEach((h) => { const [a, b] = halfVerses(h); for (let v = a; v <= b; v++) only.add(v); });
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
  const q = QUICK.filter(([k]) => m || k === 'clear');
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
    ${m ? `<div class="tzq-legend"><span class="tzq-lo">Old</span><span class="tzq-lr">Recent</span><span class="tzq-ln">New</span><span class="tzq-ls">Chosen</span></div>` : '<div class="tzq-note">Tap a juz to choose it, or tap Whole Quran.</div>'}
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
const pageMemo = new Map();
async function pageVerses(p) {
  if (p < 1 || p > PAGES) return [];
  if (pageMemo.has(p)) return pageMemo.get(p);
  if (typeof fetchPageCached !== 'function') throw new Error('no page source');
  const d = await fetchPageCached(p);
  const vs = (d && d.verses) || [];
  pageMemo.set(p, vs);
  if (pageMemo.size > 60) pageMemo.delete(pageMemo.keys().next().value);
  return vs;
}
const wordsOf = (v) => (v.words || []).filter((w) => w.char_type_name === 'word');
async function verse(abs) {   // {abs, s, a, text, words:[...], page, line}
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
      await qcfFonts(glyphs);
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
function start(kind, r) {
  if (!KINDS[kind] || !r) return;
  injectCss();
  G = { kind, mode: kind === 'where' ? prefs.mode : null, range: r, pool: portionVerses(r), n: 0, score: 0, items: [], used: new Set(), bad: new Set(), cur: null, streak: 0, best: 0, busy: false, at: Date.now() };
  mount();
  next();
}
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
}
function isOpen() { const r = $('tzqGame'); return !!(r && r.classList.contains('open')); }
function close() {
  const r = $('tzqGame'); if (r) { r.classList.remove('open'); r.innerHTML = ''; }
  document.body.classList.remove('tzq-on');
  if (G && G.items.length && !G.saved) save();
  G = null;
  redrawHome();
}
function randomPick(test) {
  // fresh ayahs first; once every one that fits has been used, they come round again
  const fits = G.pool.filter((v) => !G.bad.has(v) && (!test || test(v)));
  if (!fits.length) return null;
  const fresh = fits.filter((v) => !G.used.has(v));
  const from = fresh.length ? fresh : fits;
  return from[Math.floor(Math.random() * from.length)];
}
async function next() {
  if (!G) return;
  if (G.n >= KINDS[G.kind].n) { summary(); return; }
  G.cur = null; G.busy = true; draw();
  // a page that will not load (offline, never seen) → try another spot, a few times
  for (let t = 0; t < (G.kind === 'twins' || G.kind === 'ends' ? 12 : 4) && G && !G.cur; t++) {
    try { G.cur = G.kind === 'where' ? await makeWhere() : G.kind === 'flow' ? await makeFlow() : G.kind === 'ends' ? await makeEnds() : await makeTwins(); } catch (e) { G.cur = null; }
  }
  G.busy = false;
  if (!G) return;
  if (!G.cur) G.cur = { error: true };
  draw();
}

/* Spot the Spot ─────────────────────────────────────────────────────────── */
async function makeWhere() {
  const v0 = randomPick(); if (!v0) return null;
  G.used.add(v0);
  const first = await verse(v0); if (!first) return null;
  const vs = [first];
  let words = first.words.length;
  for (let k = 1; k < 3 && words < 14; k++) {
    const x = verseFromAbs(v0 + k); if (!x || x.surah !== first.s) break;
    const nv = await verse(v0 + k); if (!nv) break;
    vs.push(nv); words += nv.words.length;
  }
  let shown = vs.map((v) => qtext(v)).join(SEP);
  if (first.words.length > 40) shown = qtext(first, 0, 30) + MORE;
  return { v: first, vs, html: shown, gj: null, gp: null, gs: null, ga: null, hint: false, done: false, res: null };
}
function surahsInJuz(j) {
  const out = [];
  for (let s = 1; s <= 114; s++) { const a = juzForVerse(s, 1), b = juzForVerse(s, AYAH_COUNTS[s - 1]); if (a <= j && b >= j) out.push(s); }
  return out;
}
function whereReady(c) { return G.mode === 'page' ? !!c.gp : !!(c.gs && c.ga >= 1 && c.ga <= AYAH_COUNTS[c.gs - 1]); }
const decay = (pagesOff) => Math.round(MAXP * Math.exp(-pagesOff / DECAY));
async function checkWhere() {
  const c = G.cur; if (!c || c.done || !whereReady(c) || G.busy) return;
  const ans = c.v;
  let pts, gPos, aPos, msg, guessRef;
  if (G.mode === 'page') {
    const d = Math.abs(c.gp - ans.page);
    pts = decay(d); gPos = c.gp; aPos = ans.page; guessRef = 'p. ' + c.gp;
    msg = `You said page ${c.gp}: ${d === 0 ? 'exactly right' : d + ' page' + (d === 1 ? '' : 's') + ' away'}.`;
  } else {
    G.busy = true; draw();
    let gv = null; try { gv = await verse(absVerse(c.gs, c.ga)); } catch (e) { gv = null; }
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
  c.done = true; c.res = { pts, gPos, aPos, msg };
  G.score += pts; G.n++;
  G.items.push({ ref: ans.s + ':' + ans.a, page: ans.page, guess: guessRef, pts, hint: c.hint });
  if (G.mode === 'page' && juzOfPage(c.gp) !== juzOfPage(ans.page)) c.gj = juzOfPage(ans.page);
  draw();
}
function stripHtml(gPos, aPos) {
  const mn = Math.min(gPos, aPos), mx = Math.max(gPos, aPos), pad = Math.max(3, (mx - mn) * 0.25);
  let A = Math.max(1, mn - pad), B = Math.min(PAGES, mx + pad);
  if (B - A < 12) { const c = (A + B) / 2; A = Math.max(1, c - 6); B = Math.min(PAGES, A + 12); A = Math.max(1, B - 12); }
  const X = (p) => ((p - A) / (B - A) * 100).toFixed(2);
  return `<div class="tzq-strip" aria-hidden="true"><span class="gap" style="left:${X(mn)}%;width:${(X(mx) - X(mn)).toFixed(2)}%"></span><span class="mk you" style="left:${X(gPos)}%"></span><span class="mk ans" style="left:${X(aPos)}%"></span></div>
    <div class="tzq-stripl"><span>p. ${Math.round(A)}</span><span><b class="you">●</b> your guess &nbsp; <b class="ans">◆</b> the right place</span><span>p. ${Math.round(B)}</span></div>`;
}
function whereHtml() {
  const c = G.cur, m = mapStr(), ans = c.v;
  let cells = '';
  for (let j = 1; j <= 30; j++) {
    const st = cellStat(j, m, new Set());
    cells += `<button class="tzq-jz${c.gj === j ? ' cur' : ''}" data-gj="${j}" ${c.done ? 'tabindex="-1"' : ''}>${j}${m ? bar(st) : ''}</button>`;
  }
  let box = '';
  if (c.gj && G.mode === 'page') {
    let pgs = '';
    for (let p = juzStart(c.gj); p <= juzEnd(c.gj); p++) pgs += `<button class="tzq-pg${c.gp === p ? ' sel' : ''}${c.done && p === ans.page ? ' ans' : ''}" data-gp="${p}">${p}</button>`;
    box = `<div class="tzq-more"><div class="tzq-pghead">Pages of juz ${c.gj}</div><div class="tzq-pgs">${pgs}</div></div>`;
  } else if (c.gj) {
    const ss = surahsInJuz(c.gj);
    box = `<div class="tzq-more"><div class="tzq-pghead">Surahs in juz ${c.gj}</div>
      <div class="tzq-row">${ss.map((s) => `<button class="tzq-part${c.gs === s ? ' sel' : ''}${c.done && s === ans.s ? ' ans' : ''}" data-gs="${s}">${s} ${E(sname(s))}</button>`).join('')}</div>
      ${c.gs ? `<label class="tzq-ayah">Ayah <input id="tzqAyah" type="number" inputmode="numeric" min="1" max="${AYAH_COUNTS[c.gs - 1]}" value="${c.ga || ''}" placeholder="?" ${c.done ? 'disabled' : ''}> <span class="tzq-note">of ${AYAH_COUNTS[c.gs - 1]}</span></label>` : ''}
    </div>`;
  }
  const step = c.done ? '' : !c.gj ? 'Which juz?' : G.mode === 'page' ? (!c.gp ? `Which page of juz ${c.gj}?` : 'Check your guess') : (!c.gs ? 'Which surah?' : !c.ga ? `Which ayah of ${sname(c.gs)}?` : 'Check your guess');
  const res = c.res ? `<div class="tzq-res">
      <b class="tzq-big ${c.res.pts >= 4000 ? 'good' : c.res.pts >= 1500 ? 'mid' : 'far'}">+${fmt(c.res.pts)}</b>
      <div class="tzq-meter"><i style="width:${(c.res.pts / MAXP * 100).toFixed(1)}%"></i></div>
      ${stripHtml(c.res.gPos, c.res.aPos)}
      <div>It is <b>${E(sname(ans.s))} ${ans.s}:${ans.a}</b>, page ${ans.page}, juz ${juzOfPage(ans.page)}. ${c.res.msg}${c.hint ? ' The hint halved the points.' : ''}</div>
      ${cfg.goVerse ? `<div><button class="tzq-btn tzq-sm" data-a="open">Open it in the mushaf</button></div>` : ''}
    </div>` : '';
  const kb = G.mode === 'ayah' ? 'Enter' : 'Space';
  return `<div class="tzq-passage" dir="rtl" lang="ar">${c.html}${c.hint ? `<span class="tzq-hint" dir="ltr">${E(sname(ans.s))}</span>` : ''}</div>
    ${step ? `<div class="tzq-step">${E(step)}</div>` : ''}
    <div class="tzq-map">${cells}</div>
    ${box}
    ${res}
    <div class="tzq-acts">${c.done ? '' : `<button class="tzq-btn" data-a="hint" ${c.hint ? 'disabled' : ''}>Hint: show the surah <kbd>H</kbd></button>`}<span class="tzq-sp"></span>
      <button class="tzq-btn tzq-pri" data-a="${c.done ? 'next' : 'check'}" ${c.done || whereReady(c) ? '' : 'disabled'}>${c.done ? (G.n >= KINDS[G.kind].n ? 'See the round' : 'Next passage') : 'Check'} <kbd>${kb}</kbd></button></div>`;
}

/* Catch the Flow ────────────────────────────────────────────────────────── */
function opening(ws, k) { return ws.length <= k ? ws.join(' ') : ws.slice(0, k).join(' ') + ' …'; }
async function makeFlow() {
  const ok = (v) => { const x = verseFromAbs(v), y = verseFromAbs(v + 1); return x && y && x.surah === y.surah; };
  const v0 = randomPick(ok); if (!v0) return null;
  G.used.add(v0);
  const cue = await verse(v0), nxt = await verse(v0 + 1);
  if (!cue || !nxt) return null;
  // the wrong choices: other ayahs close by, so they sound like they belong
  const near = [];
  for (let d = 2; d <= 14 && near.length < 12; d++) for (const v of [v0 + d, v0 - d + 1]) { if (v >= 1 && v <= 6236 && v !== v0 && v !== v0 + 1) near.push(v); }
  const pool = [];
  for (const v of near) {
    if (pool.length >= 8) break;
    const x = await verse(v); if (!x) continue;
    if (x.text === nxt.text || x.text === cue.text) continue;   // repeated ayahs would be right too
    if (pool.some((y) => y.text === x.text)) continue;
    pool.push(x);
  }
  if (pool.length < 3) return null;
  const sameSurah = pool.filter((x) => x.s === cue.s), other = pool.filter((x) => x.s !== cue.s);
  const wrong = shuffle(sameSurah).concat(shuffle(other)).slice(0, 3);
  const opts = shuffle([nxt].concat(wrong));
  // show as many opening words as it takes for the four to read differently
  let k = 6;
  while (k < 40 && new Set(opts.map((o) => opening(o.words, k))).size < opts.length) k += 2;
  const cueText = cue.words.length > 45 ? '<span class="tzq-ell">…</span> ' + qtext(cue, cue.words.length - 35) : qtext(cue);
  return { cue, nxt, answer: nxt, opts, k, cueText, pick: null, done: false };
}
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function pickFlow(i) {
  const c = G.cur; if (!c || c.done || G.busy || !c.opts || !c.opts[i]) return;
  c.pick = i; c.done = true;
  const right = c.opts[i] === c.answer;
  G.n++; if (right) { G.right = (G.right || 0) + 1; G.streak++; G.best = Math.max(G.best, G.streak); } else G.streak = 0;
  G.score = choiceScore(G.right || 0, G.best);
  const q = G.kind === 'flow' ? c.cue : G.kind === 'ends' ? c.v : c.answer;
  G.items.push({ ref: q.s + ':' + q.a, guess: c.opts[i].s + ':' + c.opts[i].a, pts: right ? 1 : 0 });
  draw();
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
async function makeTwins() {
  const T = await loadTwins();
  if (!G.pool.some((v) => T.has(v) && !G.bad.has(v))) return { none: true };
  const v0 = randomPick((v) => T.has(v)); if (!v0) return null;
  G.used.add(v0);
  const ans = await verse(v0); if (!ans) return null;
  const twins = [];
  for (const [t] of T.get(v0)) {
    if (twins.length >= 3) break;
    let x = null; try { x = await verse(t); } catch (e) { x = null; }
    if (!x || x.text === ans.text || twins.some((y) => y.text === x.text)) continue;
    twins.push(x);
  }
  if (!twins.length) { G.bad.add(v0); return null; }   // only exact repeats: nothing to tell apart
  const pv = verseFromAbs(v0 - 1);
  const prev = pv && pv.surah === ans.s ? await verse(v0 - 1) : null;
  const opts = shuffle([ans].concat(twins));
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
async function makeEnds() {
  const D = await loadEnds();
  if (!G.pool.some((v) => D.x[v] != null && !G.bad.has(v))) return { none: true };
  const v0 = randomPick((v) => D.x[v] != null); if (!v0) return null;
  G.used.add(v0);
  const v = await verse(v0); if (!v) return null;
  const fi = D.x[v0], f = D.e[fi];
  if (v.words.length < f.n + 3) { G.bad.add(v0); return null; }   // too little ayah left to go on
  const right = { fam: fi, html: qtext(v, v.words.length - f.n), s: v.s, a: v.a, abs: v.abs };
  // pz10: the closest two wrong options always, the third from the next few, so a round does not repeat itself
  const cand = (D.d[v0] || []).filter((i) => i !== fi);
  const pickN = cand.slice(0, 2).concat(shuffle(cand.slice(2, 6)).slice(0, 1)).map((i) => ({ i }));
  if (pickN.length < 2) { G.bad.add(v0); return null; }
  // drawn from their own ayahs, all at once; if any of those pages cannot be had (offline), every choice
  // is shown in the plain text instead, so that the right one never stands out by its font
  const got = await Promise.all(pickN.map((x) => endingOf(x.i).catch(() => null)));
  let opts = [right].concat(got.filter(Boolean));
  if (got.some((o) => !o)) {
    const plain = (fi2) => ({ fam: fi2, html: `<span class="tzq-u">${E(D.e[fi2].disp)}</span>`, s: verseFromAbs(D.e[fi2].ayahs[0]).surah, a: verseFromAbs(D.e[fi2].ayahs[0]).ayah });
    right.html = plain(fi).html;
    opts = [right].concat(pickN.map((x) => plain(x.i)));
  }
  const cut = v.words.length - f.n, from = Math.max(0, cut - 30);
  const cueHtml = (from ? '<span class="tzq-ell">…</span> ' : '') + qtext(v, from, cut) + ' <span class="tzq-blank" aria-label="the ending">' + '⋯'.repeat(3) + '</span>';
  return { v, answer: right, opts: shuffle(opts), cueHtml, pick: null, done: false };
}
function endsHtml() {
  const c = G.cur;
  if (c.none) return `<div class="tzq-wait">None of the ayahs in this portion end with one of the shared endings. Choose a bigger one.<div class="tzq-acts"><button class="tzq-btn tzq-pri" data-a="portion">Change portion</button></div></div>`;
  const a = c.answer, ok = c.done && c.opts[c.pick] === a;
  return `<div class="tzq-step">${E(sname(c.v.s))}, ayah ${c.v.a}: how does it end?</div>
    <div class="tzq-passage" dir="rtl" lang="ar">${c.done ? qtext(c.v, Math.max(0, c.v.words.length - EN.e[a.fam].n - 30)) : c.cueHtml}</div>
    <div class="tzq-opts">${c.opts.map((o, i) => {
      const cls = !c.done ? '' : o === a ? ' right' : i === c.pick ? ' wrong' : ' dim';
      return `<button class="tzq-opt${cls}" data-o="${i}" ${c.done ? 'tabindex="-1"' : ''}><kbd class="tzq-k">${i + 1}</kbd><span dir="rtl" lang="ar">${o.html}</span>${c.done ? `<small>${o === a ? 'this ayah' : 'as in ' + o.s + ':' + o.a}</small>` : ''}</button>`;
    }).join('')}</div>
    ${c.done ? `<div class="tzq-res"><b class="tzq-big ${ok ? 'good' : 'far'}">${ok ? 'Right' : 'Not this time'}</b>
      <div>${EN.e[a.fam].c === 1 ? 'Only this ayah ends this way.' : EN.e[a.fam].c + ' ayahs end this way.'}${G.streak > 1 ? ` ${G.streak} in a row.` : ''}</div>
      ${cfg.goVerse ? `<div><button class="tzq-btn tzq-sm" data-a="open">Open it in the mushaf</button></div>` : ''}</div>` : ''}
    <div class="tzq-acts"><span class="tzq-sp"></span>${c.done ? `<button class="tzq-btn tzq-pri" data-a="next">${G.n >= KINDS[G.kind].n ? 'See the round' : 'Next ayah'} <kbd>Space</kbd></button>` : `<span class="tzq-note tzq-keys">Pick with 1–${c.opts.length} or tap</span>`}</div>`;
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
      return `<button class="tzq-opt${cls}" data-o="${i}" ${c.done ? 'tabindex="-1"' : ''}><kbd class="tzq-k">${i + 1}</kbd><span dir="rtl" lang="ar">${words(o)}</span>${c.done ? `<small>${o.s}:${o.a}</small>` : ''}</button>`;
    }).join('')}</div>
    ${c.done ? `<div class="tzq-res"><b class="tzq-big ${right ? 'good' : 'far'}">${right ? 'Right' : 'Not this time'}</b>
      <div>${E(sname(a.s))} ${a.s}:${a.a} is the one marked right. The marked words are where its twin${c.opts.length > 2 ? 's differ' : ' differs'}${c.opts.filter((o) => o !== a).map((o) => ' (' + o.s + ':' + o.a + ')').join('')}.${G.streak > 1 ? ` ${G.streak} in a row.` : ''}</div>
      ${cfg.goVerse ? `<div><button class="tzq-btn tzq-sm" data-a="open">Open it in the mushaf</button></div>` : ''}</div>` : ''}
    <div class="tzq-acts"><span class="tzq-note">Look-alikes from the Quranic Universal Library</span><span class="tzq-sp"></span>${c.done ? `<button class="tzq-btn tzq-pri" data-a="next">${G.n >= KINDS[G.kind].n ? 'See the round' : 'Next ayah'} <kbd>Space</kbd></button>` : `<span class="tzq-note tzq-keys">Pick with 1–${c.opts.length} or tap</span>`}</div>`;
}
function flowHtml() {
  const c = G.cur;
  const right = c.done && c.opts[c.pick] === c.nxt;
  return `<div class="tzq-step">What comes after this ayah?</div>
    <div class="tzq-passage" dir="rtl" lang="ar">${c.cueText}</div>
    <div class="tzq-opts">${c.opts.map((o, i) => {
      const cls = !c.done ? '' : o === c.nxt ? ' right' : i === c.pick ? ' wrong' : ' dim';
      return `<button class="tzq-opt${cls}" data-o="${i}" ${c.done ? 'tabindex="-1"' : ''}><kbd class="tzq-k">${i + 1}</kbd><span dir="rtl" lang="ar">${c.done && o === c.nxt ? qtext(o) : qtext(o, 0, c.k) + (o.words.length > c.k ? MORE : '')}</span>${c.done ? `<small>${o.s}:${o.a}</small>` : ''}</button>`;
    }).join('')}</div>
    ${c.done ? `<div class="tzq-res"><b class="tzq-big ${right ? 'good' : 'far'}">${right ? 'Right' : 'Not this time'}</b>
      <div>${E(sname(c.cue.s))} ${c.cue.s}:${c.cue.a} is followed by ${c.nxt.s}:${c.nxt.a}${G.streak > 1 ? ` · ${G.streak} in a row` : ''}.</div>
      ${cfg.goVerse ? `<div><button class="tzq-btn tzq-sm" data-a="open">Open it in the mushaf</button></div>` : ''}</div>` : ''}
    <div class="tzq-acts"><span class="tzq-sp"></span>${c.done ? `<button class="tzq-btn tzq-pri" data-a="next">${G.n >= KINDS[G.kind].n ? 'See the round' : 'Next ayah'} <kbd>Space</kbd></button>` : '<span class="tzq-note tzq-keys">Pick with 1–4 or tap</span>'}</div>`;
}

/* shared frame ──────────────────────────────────────────────────────────── */
function draw() {
  const root = $('tzqGame'); if (!root || !G) return;
  const K = KINDS[G.kind];
  const ae = document.activeElement, typing = ae && ae.id === 'tzqAyah';
  const caret = typing ? ae.selectionStart : null;
  const scoreTxt = `${fmt(G.score)} <small>/ ${fmt(ROUND_MAX)}</small>`;
  const num = Math.min(G.n + (G.cur && !G.cur.done ? 1 : 0), K.n) || 1;
  let body;
  if (G.done) body = summaryHtml();
  else if (G.busy && !G.cur) body = '<div class="tzq-wait">Finding a passage…</div>';
  else if (!G.cur || G.cur.error) body = `<div class="tzq-wait">The Quran text could not be loaded. Check the connection and try again.<div class="tzq-acts"><button class="tzq-btn tzq-pri" data-a="retry">Try again</button></div></div>`;
  else body = G.kind === 'where' ? whereHtml() : G.kind === 'flow' ? flowHtml() : G.kind === 'ends' ? endsHtml() : twinsHtml();
  root.innerHTML = `<div class="tzq-top"><div class="tzq-topin"><b>${K.name}</b>${G.kind === 'where' ? `<span class="tzq-pill">${G.mode === 'ayah' ? 'Surah &amp; ayah' : 'By page'}</span>` : ''}<span class="tzq-pill tzq-por">${E(G.range.label || '')}</span><span class="tzq-sp"></span>
      ${G.done ? '' : `<span class="tzq-pill"><span class="tzq-wd">${G.kind === 'where' ? 'Passage' : 'Ayah'}</span> <b>${num}</b>/${K.n}</span>`}<span class="tzq-pill"><span class="tzq-wd">Score</span> <b>${scoreTxt}</b></span>
      <button class="tzq-x" data-a="close" aria-label="Close">✕</button></div></div>
    <div class="tzq-frame"><div class="tzq-body${G.busy ? ' busy' : ''}">${body}</div></div>`;
  if (typing) { const q = $('tzqAyah'); if (q) { q.focus(); try { q.setSelectionRange(caret, caret); } catch (e) { /* number inputs */ } } }
  else if (G.kind === 'where' && G.cur && G.cur.gs && !G.cur.ga && !G.cur.done) { const q = $('tzqAyah'); if (q) q.focus(); }
}
function onGameInput(e) {
  if (e.target.id !== 'tzqAyah' || !G || !G.cur) return;
  const n = parseInt(e.target.value, 10); G.cur.ga = Number.isFinite(n) ? n : null; draw();
}
function onGameClick(e) {
  const b = e.target.closest('button'); if (!b || !G) return;
  const c = G.cur, a = b.dataset.a;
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
  if (a === 'open' && c) { const v = c.v || c.answer; close(); if (cfg.goVerse) cfg.goVerse(v.s, v.a); return; }
  if (!c || c.done) return;
  if (a === 'check') { checkWhere(); return; }
  if (a === 'hint') { c.hint = true; draw(); return; }
  if (b.dataset.gj) { c.gj = +b.dataset.gj; c.gp = c.gs = c.ga = null; draw(); return; }
  if (b.dataset.gp) { c.gp = +b.dataset.gp; draw(); return; }
  if (b.dataset.gs) { c.gs = +b.dataset.gs; c.ga = null; draw(); return; }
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
  if ((e.key === 'h' || e.key === 'H') && !inAyah) { c.hint = true; draw(); return true; }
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
function logRaw() { try { const l = JSON.parse(localStorage.getItem(K_LOG) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function logAll() {   // this person's rounds (a shared device keeps each student's apart)
  let me = null; try { me = cfg.who ? cfg.who() : null; } catch (e) { me = null; }
  return logRaw().filter((x) => x && (!me || !x.who || x.who === me)).map(rescale);
}
function save() {
  if (!G || G.saved || !G.items.length) return;
  G.saved = true;
  const K = KINDS[G.kind];
  let who = null; try { who = cfg.who ? cfg.who() : null; } catch (e) { who = null; }
  const r = G.range, whole = isWholeR(r);
  // v:2 (pz3): whole = played over the whole Quran, the only rounds that can be compared between people later
  const entry = { v: 2, at: new Date().toISOString(), app: cfg.app, who, kind: G.kind, mode: G.mode, label: r.label || '', whole,
    n: G.items.length, score: G.score, max: ROUND_MAX, right: CHOICE.has(G.kind) ? (G.right || 0) : undefined, run: CHOICE.has(G.kind) ? G.best : undefined, full: G.items.length >= K.n, items: G.items };
  try {
    const l = logRaw(); l.push(entry);
    while (l.length > LOG_MAX) l.shift();
    for (let i = 0; i < l.length - ITEMS_KEEP; i++) if (l[i].items) delete l[i].items;
    localStorage.setItem(K_LOG, JSON.stringify(l));
  } catch (e) { /* storage full */ }
}
// pz10 (Emad): scores are kept for every range; whole-Quran rounds are kept apart, as the only ones that
// will count when competing with other students. Bests are per kind of range: whole Quran, or any other.
function bestOf(kind, mode, whole) {
  let b = null;
  logAll().forEach((x) => { if (x.kind === kind && x.full && (kind !== 'where' || (x.mode || 'page') === (mode || 'page')) && (whole == null || !!x.whole === !!whole) && (b == null || x.score > b)) b = x.score; });
  return b;
}
function summary() {
  G.whole = isWholeR(G.range);
  const prev = bestOf(G.kind, G.mode, G.whole);
  const before = new Set(earned().map((m) => m[1]));
  save();
  const now = earned();
  G.newMs = now.filter((m) => !before.has(m[1]));
  prefs.ms = prefs.ms || {}; now.forEach((m) => { if (!prefs.ms[m[1]]) prefs.ms[m[1]] = new Date().toISOString().slice(0, 10); }); savePrefs();
  G.done = true; G.prevBest = prev; G.cur = null;
  G.perfect = G.items.length >= KINDS[G.kind].n && G.score >= ROUND_MAX;
  draw();
  if (G.newMs.length || G.perfect || (prev != null && G.score > prev)) confetti(G.newMs.length || G.perfect ? 90 : 40);
  const f = document.querySelector('#tzqGame ' + (popOn() ? '[data-a="pshare"],#tzqGame [data-a="mshare"]' : '[data-a="again"]')); if (f) f.focus({ preventScroll: true });
  const root = $('tzqGame'); if (root) root.scrollTop = 0;   // the celebration and the score first
}
// pz8: a burst of confetti over the round's end (none when the device asks for less motion)
function confetti(n) {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = $('tzqGame'); if (!root) return;
  const box = document.createElement('div'); box.className = 'tzq-confetti'; box.setAttribute('aria-hidden', 'true');
  const C = ['#c9a227', '#3e9b2f', '#b8560c', '#2f6db5', '#e8e9ea', '#a33b6b'];
  let h = '';
  for (let i = 0; i < n; i++) {
    const x = Math.random() * 100, d = 1.6 + Math.random() * 1.6, dl = Math.random() * 0.5, r = Math.round(Math.random() * 720 - 360), dx = Math.round(Math.random() * 160 - 80);
    h += `<i style="left:${x.toFixed(1)}%;background:${C[i % C.length]};animation-duration:${d.toFixed(2)}s;animation-delay:${dl.toFixed(2)}s;--r:${r}deg;--dx:${dx}px;${i % 3 ? '' : 'border-radius:50%;'}"></i>`;
  }
  box.innerHTML = h; root.appendChild(box);
  setTimeout(() => box.remove(), 4000);
}
function summaryHtml() {
  const K = KINDS[G.kind], max = ROUND_MAX;
  const best = G.prevBest == null || G.score > G.prevBest;
  const rows = G.items.map((x, i) => G.kind === 'where'
    ? `<tr><td>${i + 1}</td><td>${E(sname(+x.ref.split(':')[0]))} ${x.ref} · p. ${x.page}</td><td>${E(x.guess)}${x.hint ? ' · hint' : ''}</td><td>${fmt(x.pts)}</td></tr>`
    : `<tr><td>${i + 1}</td><td>${G.kind !== 'flow' ? E(sname(+x.ref.split(':')[0])) + ' ' : 'after '}${x.ref}</td><td>${x.pts ? 'Right' : G.kind === 'ends' ? 'You picked the ending of ' + E(x.guess) : 'You picked ' + E(x.guess)}</td><td>${x.pts ? '✓' : '·'}</td></tr>`).join('');
  // pz12 (Emad): new milestones and perfect rounds (every time) pop up over the round's end, each with Share
  const ms = G.newMs || [];
  const cele = popOn() ? `<div class="tzq-mpop" role="dialog" aria-modal="true" aria-label="${G.perfect ? 'Perfect round' : 'Milestone reached'}"><div class="tzq-cele">
      ${G.perfect ? `<div class="tzq-celeh">Perfect round!</div><div class="tzq-perf">${fmt(G.score)} <small>/ ${fmt(ROUND_MAX)}</small></div><div><button class="tzq-btn tzq-pri" data-a="pshare">Share</button></div>` : ''}
      ${ms.length ? `<div class="tzq-celeh${G.perfect ? ' tzq-celeh2' : ''}">${ms.length === 1 ? 'Milestone reached!' : ms.length + ' milestones reached!'}</div>
      <div class="tzq-celeb">${ms.map(([i, n, , d]) => `<span class="tzq-bigbadge"><i>${i}</i><b>${E(n)}</b><small>${E(d || '')}</small><button class="tzq-btn tzq-pri tzq-sm" data-a="mshare" data-ms="${E(n)}">Share</button></span>`).join('')}</div>` : ''}
      <div class="tzq-acts tzq-cacts"><button class="tzq-btn" data-a="mclose">Continue <kbd>↵</kbd></button></div></div></div>`
    : G.perfect ? `<div class="tzq-acts tzq-cacts2"><b>Perfect round!</b><button class="tzq-btn tzq-pri tzq-sm" data-a="pshare">Share</button></div>` : '';
  return `${cele}<div class="tzq-sumcard">
    <div class="tzq-step">Round over</div>
    <b class="tzq-big">${fmt(G.score)} <small>/ ${fmt(max)}</small></b>
    <div class="tzq-meter"><i style="width:${(G.score / max * 100).toFixed(1)}%"></i></div>
    <div class="tzq-note">${G.whole ? '<b>Whole Quran round.</b> ' : ''}${best ? (G.prevBest == null ? (G.whole ? 'Your first full whole-Quran round here.' : 'Your first full round here.') : (G.whole ? 'A new whole-Quran best!' : 'A new best round!')) : 'Your best ' + (G.whole ? 'whole-Quran round' : 'round on a chosen range') + ' so far: ' + fmt(G.prevBest) + '.'}${CHOICE.has(G.kind) ? ` ${G.right || 0} right × 2,000 + longest run of ${G.best} in a row × 500.` : ''}</div>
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
   from this device's puzzle log. Rounds keep whole (played over the whole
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
function milestones(L, st) {
  const full = L.filter((x) => x.full);
  const exact = L.some((x) => x.kind === 'where' && (x.items || []).some((i) => i.pts === MAXP && !i.hint));
  const twins = L.filter((x) => x.kind === 'twins').reduce((t, x) => t + (+x.right || 0), 0);
  const got = prefs.ms || {};   // pz8: once earned, kept (older rounds lose their answers after 200)
  const perfect = (k) => full.some((x) => x.kind === k && x.score >= x.max);
  return [
    ['✓', 'First round', full.length > 0, 'Finish any puzzle round.'],
    ['3', '3-day streak', st.best >= 3, 'Play a full round on 3 days in a row.'],
    ['★', 'Spot on: exact place', exact, 'In Spot the Spot, find a passage exactly, with no hint.'],
    ['7', '7-day streak', st.best >= 7, 'Keep your streak going for a week.'],
    ['⇄', '10 twins told apart', twins >= 10, 'Pick the right wording 10 times in Twin Twisters.'],
    ['10', 'Catch the Flow: 10 of 10', perfect('flow'), 'Get every ayah right in a round of Catch the Flow.'],
    ['۝', 'Seal the Deal: 10 of 10', perfect('ends'), 'Get every ending right in a round of Seal the Deal.'],
    ['25k', 'Perfect Spot the Spot', perfect('where'), 'Score the full 25,000 in a round of Spot the Spot.'],
    ['30', '30-day streak', st.best >= 30, 'Keep your streak going for 30 days.'],
    ['50', '50 rounds', full.length >= 50, 'Finish 50 rounds.'],
    ['100', '100 rounds', full.length >= 100, 'Finish 100 rounds.'],
  ].map((m) => { m[2] = m[2] || !!got[m[1]]; return m; });
}
function popOn() { return !!(G && G.done && !G.msSeen && ((G.newMs || []).length || G.perfect)); }
/* pz12: sharing. Not a screenshot of the page: a square card drawn for the purpose, so it looks the same
   from any screen and carries nothing private (no name). Phones get the share sheet; elsewhere the
   picture is downloaded. */
function cardBlob(o) {   // o: {kick, icon, title, line, foot}
  const W = 1080, c = document.createElement('canvas'); c.width = W; c.height = W;
  const x = c.getContext('2d'), F = (w, z) => `${w} ${z}px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif`;
  const g = x.createLinearGradient(0, 0, W, W); g.addColorStop(0, '#17191c'); g.addColorStop(1, '#3a3112'); x.fillStyle = g; x.fillRect(0, 0, W, W);
  x.strokeStyle = 'rgba(201,162,39,.35)'; x.lineWidth = 3; x.strokeRect(48, 48, W - 96, W - 96);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#c9a227'; x.font = F(600, 34); x.fillText(o.kick, W / 2, 190);
  x.beginPath(); x.arc(W / 2, 420, 150, 0, Math.PI * 2); x.fillStyle = '#c9a227'; x.fill();
  x.lineWidth = 12; x.strokeStyle = '#fdf3d4'; x.stroke();
  x.fillStyle = '#17191c'; x.font = F(700, o.icon.length > 2 ? 96 : 130); x.fillText(o.icon, W / 2, 426);
  x.fillStyle = '#ffffff'; let z = 72; x.font = F(700, z); while (x.measureText(o.title).width > W - 180 && z > 40) { z -= 4; x.font = F(700, z); }
  x.fillText(o.title, W / 2, 680);
  x.fillStyle = 'rgba(232,233,234,.85)'; x.font = F(400, 38); x.fillText(o.line || '', W / 2, 765, W - 180);
  x.fillStyle = 'rgba(232,233,234,.65)'; x.font = F(400, 32); x.fillText(o.foot || '', W / 2, 850, W - 180);
  x.fillStyle = '#c9a227'; x.font = F(600, 38); x.fillText('Tehfiz Puzzles', W / 2, 950);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}
const longDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
// pz13 (Emad): Share opens a small sheet with the picture, Share… (where the device can) and Download
let sheet = null;
async function shareCard(o, file, text, btn) {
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
function shareMs(name, btn) {
  const L = logAll(), st = streaks(L), m = milestones(L, st).find((x) => x[1] === name); if (!m) return;
  const d = (prefs.ms || {})[name], n = L.filter((r) => r.full).length;
  shareCard({ kick: 'MILESTONE REACHED', icon: m[0], title: m[1], line: m[3],
    foot: `${d ? longDate(d + 'T12:00') + '  ·  ' : ''}${n} round${n === 1 ? '' : 's'}  ·  best streak ${st.best} day${st.best === 1 ? '' : 's'}` },
  'tehfiz-milestone-' + name.replace(/[^a-z0-9]+/gi, '-').toLowerCase(), `I reached "${name}" in Tehfiz Puzzles.`, btn);
}
function sharePerfect(btn) {
  if (!G) return;
  const K = KINDS[G.kind], w = isWholeR(G.range);
  shareCard({ kick: 'PERFECT ROUND', icon: '★', title: K.name, line: `${fmt(G.score)} / ${fmt(ROUND_MAX)}${G.kind === 'where' ? (G.mode === 'ayah' ? '  ·  surah & ayah' : '  ·  by page') : ''}`,
    foot: `${longDate(Date.now())}  ·  ${w ? 'Whole Quran' : (G.range.label || '')}` },
  'tehfiz-perfect-' + G.kind, `A perfect round of ${K.name} in Tehfiz Puzzles.`, btn);
}
function earned() { const L = logAll(); return milestones(L, streaks(L)).filter((m) => m[2]); }
let homeOn = false, homeR = null;
function savedPortion() {
  const p = prefs.portion;
  if (p && p.a && p.b) return { a: p.a, b: p.b, only: p.only ? new Set(p.only) : null, label: p.label || '' };
  const m = mapStr();
  return m ? toRange(quickSet('mem', m), [], 'All memorised') : { a: 1, b: 6236, only: null, label: 'Whole Quran' };
}
function setPortion(r) {
  homeR = r;
  prefs.portion = r ? { a: r.a, b: r.b, only: r.only ? [...r.only] : null, label: r.label || '' } : null;
  savePrefs();
}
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
  const streak = `<div class="tzq-streak"><span class="tzq-flame" aria-hidden="true">✦</span><div><b>${st.cur}</b> <span class="tzq-note">day streak</span><div class="tzq-note">${E(sub)} One missed day a week is forgiven.</div></div><div class="tzq-week" aria-label="This week">${dots}</div></div>`;
  const DESC = { where: 'A passage with no page or ayah numbers. Find where it is.', flow: 'Pick the ayah that follows, from four.', twins: 'Ayahs that read almost the same. Pick the right wording.', ends: 'An ayah with its ending hidden. Pick how it ends, from four.' };
  const games = Object.keys(KINDS).map((k, i) => {
    const K = KINDS[k], mode = k === 'where' ? prefs.mode : null, max = ROUND_MAX;
    const rs = rounds(L, k, mode), last = rs[rs.length - 1];
    const bw = rs.filter((x) => x.whole), bo = rs.filter((x) => !x.whole);
    const bestW = bw.length ? Math.max(...bw.map((x) => x.score)) : null, bestO = bo.length ? Math.max(...bo.map((x) => x.score)) : null;
    const modeSw = k === 'where' ? `<div class="tzq-seg tzq-gmode" role="group" aria-label="Guess by (chosen before the round)"><button data-hmode="page" aria-pressed="${mode === 'page'}">By page</button><button data-hmode="ayah" aria-pressed="${mode === 'ayah'}">Surah &amp; ayah</button></div>` : '';
    // pz10: the Play button sits right under the description, at the same height on every card (the
    // cards share their rows), so it does not move as the stats below it grow
    return `<div class="tzq-gcard" data-play="${k}"><div class="tzq-grow"><b>${K.name}</b><span class="tzq-sp"></span><kbd class="tzq-k">${i + 1}</kbd></div>
      <small class="tzq-gdesc">${DESC[k]}</small>${modeSw || '<span class="tzq-gmode0"></span>'}
      <button class="tzq-btn tzq-pri tzq-gplay" data-play="${k}">Play ▸</button>
      <div class="tzq-gbests">${bestW == null
        ? `<div class="tzq-gbest">${bestO == null ? '–' : fmt(bestO)} <small>best</small></div>`   // pz11 (Emad): one best until a whole-Quran round is played
        : `<div class="tzq-gbest">${fmt(bestW)} <small>best · whole Quran</small></div>${bestO == null ? '' : `<div class="tzq-gbest tzq-gbest2">${fmt(bestO)} <small>best · chosen range</small></div>`}`}</div>
      ${spark(rs, max)}
      <div class="tzq-gmeta"><span>Last ${last ? fmt(last.score) + ' / ' + fmt(max) : '–'}</span><span>${rs.length} round${rs.length === 1 ? '' : 's'}${k === 'where' ? (mode === 'ayah' ? ' · surah &amp; ayah' : ' · by page') : ''}</span></div></div>`;
  }).join('');
  const ms = milestones(L, st);
  if (msPage) return msPageHtml(ms);
  const badges = `<div class="tzq-hcard tzq-msbox" tabindex="0" aria-label="Milestones: open the page"><div class="tzq-grow"><h3>Milestones</h3><span class="tzq-sp"></span><span class="tzq-note">${ms.filter((m) => m[2]).length} of ${ms.length}</span><button class="tzq-btn tzq-sm" data-a="hms">See all ›</button></div><div class="tzq-badges">${ms.map(([i, n, ok]) => `<span class="tzq-badge${ok ? '' : ' locked'}"><i>${i}</i>${n}</span>`).join('')}</div></div>`;
  const recent = L.slice().reverse().slice(0, 15);
  const maxOf = (x) => x.max || ROUND_MAX;
  const recentH = `<div class="tzq-hcard"><div class="tzq-grow"><h3>Recent rounds</h3><span class="tzq-sp"></span><span class="tzq-note">${L.filter((x) => x.full).length} full rounds played</span></div>
    ${recent.length ? `<div class="tzq-tblw"><table class="tzq-tbl tzq-rtbl"><tr><th>When</th><th>Puzzle</th><th>Portion</th><th class="n">Score</th></tr>${recent.map((x) => `<tr><td>${E(fmtWhen(tOf(x)))}</td><td>${E((KINDS[x.kind] || {}).name || x.kind)}${x.kind === 'where' ? ' <small>' + (x.mode === 'ayah' ? 'surah &amp; ayah' : 'page') + '</small>' : ''}</td><td>${x.whole ? '<span class="tzq-wq">Whole Quran</span>' : E(x.label || '')}</td><td class="n">${fmt(x.score)} / ${fmt(maxOf(x))}${x.full ? '' : ' <small>· unfinished</small>'}</td></tr>`).join('')}</table></div>`
      : '<p class="tzq-note">No rounds yet. Pick a puzzle above.</p>'}</div>`;
  return `<div class="tzq-top tzq-htop"><div class="tzq-topin"><b>Puzzles</b><span class="tzq-sp"></span><button class="tzq-x" data-a="hclose" aria-label="Close">✕</button></div></div>
    <div class="tzq-frame tzq-hframe">${rangeBar()}${streak}<div class="tzq-games">${games}</div><div class="tzq-hcols">${badges}${recentH}</div></div>`;
}
// pz10 (Emad): the range is the first thing on the page, labelled, with what it means for scores
// pz12 (Emad): the milestones page, opened from the Milestones box; each one reached can be shared
let msPage = false;
function msPageHtml(ms) {
  const got = prefs.ms || {};
  const cards = ms.map(([i, n, ok, d]) => `<div class="tzq-mscard${ok ? '' : ' locked'}"><i class="tzq-msi">${i}</i><div><b>${E(n)}</b><small>${E(d || '')}</small>
      <div class="tzq-note">${ok ? 'Reached' + (got[n] ? ' ' + longDate(got[n] + 'T12:00') : '') : 'Not yet'}</div></div>
      ${ok ? `<button class="tzq-btn tzq-sm tzq-pri" data-a="mshare" data-ms="${E(n)}">Share</button>` : ''}</div>`).join('');
  return `<div class="tzq-top tzq-htop"><div class="tzq-topin"><button class="tzq-btn tzq-sm tzq-dark" data-a="msback">‹ Puzzles</button><b>Milestones</b><span class="tzq-note tzq-dk">${ms.filter((m) => m[2]).length} of ${ms.length}</span><span class="tzq-sp"></span><button class="tzq-x" data-a="hclose" aria-label="Close">✕</button></div></div>
    <div class="tzq-frame tzq-hframe"><div class="tzq-mslist">${cards}</div></div>`;
}
function openMs(on) { msPage = on; redrawHome(); const h = $('tzqHome'); if (h) { h.scrollTop = 0; const f = h.querySelector(on ? '[data-a="msback"]' : '.tzq-msbox'); if (f) f.focus({ preventScroll: true }); } }
function rangeBar() {
  const w = isWholeR(homeR);
  return `<div class="tzq-range${w ? ' whole' : ''}"><span class="tzq-rlab">Range:</span>
    <button class="tzq-rbox" data-a="hportion" aria-label="Range: ${E(homeR ? homeR.label : 'nothing chosen')}. Change">${E(homeR ? homeR.label : 'Choose a range')} <span aria-hidden="true">▾</span></button>
    ${w ? '' : '<button class="tzq-btn tzq-sm" data-a="hwhole">Whole Quran</button>'}
    <span class="tzq-rnote">${w ? 'Whole-Quran scores are the ones that will count when competing with other students.' : 'Scores are kept for every range. Only whole-Quran rounds will count when competing with other students.'}</span></div>`;
}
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
  injectCss();
  if (window.TehfizPractice && TehfizPractice.closeHome) TehfizPractice.closeHome();
  if (window.TehfizPractice && TehfizPractice.isOpen && TehfizPractice.isOpen()) TehfizPractice.close();
  if (!homeR) homeR = savedPortion();
  homeOn = true;
  const h = homeEl();
  h.innerHTML = homeHtml();
  h.classList.add('open');
  document.body.classList.add('tzq-homeon');
  const f = h.querySelector('.tzq-gplay'); if (f) f.focus({ preventScroll: true });
}
function redrawHome() { const h = $('tzqHome'); if (h && homeOn) { const y = h.scrollTop; h.innerHTML = homeHtml(); h.scrollTop = y; } }
function closeHome() {
  homeOn = false; msPage = false;
  const h = $('tzqHome'); if (h) { h.classList.remove('open'); h.innerHTML = ''; }
  document.body.classList.remove('tzq-homeon');
}
function homeOpen() { return homeOn; }
function changePortion(then) {
  pickPortion(homeR, (x) => { if (x) { setPortion(x); if (then) { then(x); return; } } redrawHome(); }, { title: 'Play which part?', key: 'puzzles' });
}
function play(k) {
  if (!KINDS[k]) return;
  if (!homeR) { changePortion((r) => start(k, r)); return; }
  start(k, homeR);
}
function onHomeClick(e) {
  const b = e.target.closest('button');
  if (b && b.dataset.hmode) { prefs.mode = b.dataset.hmode; savePrefs(); redrawHome(); return; }   // pz6: the mode is set here, before the round, and stays for the whole round
  if (b && b.dataset.a === 'mshare') { shareMs(b.dataset.ms, b); return; }
  if (b && b.dataset.a === 'msback') { openMs(false); return; }
  if ((b && b.dataset.a === 'hms') || (!b && e.target.closest('.tzq-msbox'))) { openMs(true); return; }
  if (!b) { const card = e.target.closest('.tzq-gcard'); if (card) play(card.dataset.play); return; }
  if (b.dataset.a === 'hclose') { closeHome(); return; }
  if (b.dataset.a === 'hportion') { changePortion(); return; }
  if (b.dataset.a === 'hwhole') { setPortion({ a: 1, b: 6236, only: null, label: 'Whole Quran' }); redrawHome(); return; }
  if (b.dataset.play) play(b.dataset.play);
}
function homeKey(e) {
  if (!homeOn || isOpen() || pickOpen()) return false;
  if (window.TehfizRange && TehfizRange.isOpen && TehfizRange.isOpen()) return false;
  const t = e.target; if (t && t.closest && t.closest('input,textarea,select')) return false;
  const nm = e.key && e.key.length === 1 ? (/[A-Z]/.test(e.key) ? 'Shift+' + e.key : e.key) : null;
  const keyOf = (id, d) => { try { const a = window.TehfizKeys && TehfizKeys.list().find((x) => x.id === id); return a ? a.key : d; } catch (er) { return d; } };
  if (msPage && e.key === 'Escape') { openMs(false); return true; }
  if (!msPage && (e.key === 'Enter' || e.key === ' ') && t && t.classList && t.classList.contains('tzq-msbox')) { openMs(true); return true; }
  if (e.key === 'Escape' || (nm && nm === keyOf('puzzles', 'q'))) { closeHome(); return true; }   // the app's key handler stands aside while a dialog is up
  if (nm && nm === keyOf('practice', 'm') && window.TehfizPractice) { closeHome(); TehfizPractice.toggle(); return true; }
  const ks = Object.keys(KINDS);
  if (/^[1-4]$/.test(e.key) && !msPage) { play(ks[+e.key - 1]); return true; }
  return false;
}
function toggle() { if (homeOn && !isOpen()) closeHome(); else { if (isOpen()) close(); home(); } }

/* ── keys and wiring ─────────────────────────────────────────────────────── */
function onKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (sheet) { if (e.key === 'Escape') { closeSheet(); e.preventDefault(); } if (e.key.length === 1 || e.key === 'Escape') e.stopImmediatePropagation(); return; }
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
.tzq-mpop .tzq-cele{max-width:560px;width:100%;padding:22px 16px;box-shadow:0 20px 50px rgba(0,0,0,.35);}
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
.tzq-msi{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:var(--tzq-gold);color:#17191c;font:700 15px var(--ui-font,system-ui,sans-serif);font-style:normal;}
.tzq-mscard.locked{opacity:.6;}
.tzq-mscard.locked .tzq-msi{background:var(--tzq-hole);color:var(--ink3,#626973);}
.tzq-cele{text-align:center;background:linear-gradient(135deg,#fdf3d4,#f6e7b8);color:#17191c;border-radius:14px;padding:16px 12px;display:grid;gap:10px;animation:tzqPop .5s cubic-bezier(.2,1.4,.4,1);}
.tzq-celeh{font-size:20px;font-weight:700;}
.tzq-celeb{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;}
.tzq-bigbadge{display:grid;justify-items:center;gap:6px;min-width:110px;}
.tzq-bigbadge i{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:#c9a227;color:#17191c;font:700 18px var(--ui-font,system-ui,sans-serif);font-style:normal;box-shadow:0 0 0 4px #fff,0 6px 16px rgba(0,0,0,.2);animation:tzqSpin 1s ease-out;}
.tzq-bigbadge b{font-size:13px;max-width:140px;}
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
.tzq-home{position:fixed;inset:0;z-index:1395;background:#f6f1e3;display:none;overflow:auto;font-family:var(--ui-font,system-ui,sans-serif);color:var(--ink,#17191c);--tzq-hole:rgba(23,25,28,.08);--tzq-goldp:#fdf3d4;--tzq-gold:#c9a227;}
:root[data-tz-mode="dark"] .tzq-home{background:#17150f;--tzq-hole:rgba(232,233,234,.09);--tzq-goldp:#3a3112;}
.tzq-home.open{display:block;}
body.tzq-homeon{overflow:hidden;}
.tzq-htop{background:linear-gradient(90deg,#17191c,#2a2412);}
.tzq-htop .tzq-topin{max-width:1000px;}
.tzq-hframe{max-width:1000px;}
.tzq-hpor{max-width:340px;}
.tzq-btn.tzq-dark{background:transparent;color:#e8e9ea;border-color:rgba(255,255,255,.3);}
.tzq-streak{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:var(--parchment,#fff);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:12px;padding:12px 14px;}
.tzq-streak>div:nth-child(2){flex:1;min-width:200px;}
.tzq-streak b{font:600 26px ui-monospace,'IBM Plex Mono',monospace;}
.tzq-flame{display:inline-grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--tzq-goldp);color:var(--tzq-gold);font-size:18px;}
.tzq-week{display:flex;gap:5px;}
.tzq-week i{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font:normal 11px ui-monospace,monospace;background:var(--tzq-hole);color:var(--ink3,#626973);font-style:normal;}
.tzq-week i.on{background:var(--tzq-gold);color:#17191c;}
.tzq-week i.rest{background:none;box-shadow:inset 0 0 0 1.5px var(--tzq-gold);color:var(--ink2,#3f444b);}
.tzq-week i.fut{opacity:.45;}
.tzq-week i.today{box-shadow:0 0 0 2px var(--ink,#17191c);}
.tzq-games{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;}
@media(max-width:1000px){.tzq-games{grid-template-columns:repeat(2,minmax(0,1fr));}}
@media(max-width:820px){.tzq-games{grid-template-columns:minmax(0,1fr);}}
.tzq-gcard{display:grid;gap:7px;align-content:start;text-align:left;background:var(--parchment,#fff);color:var(--ink,#17191c);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:12px;padding:14px;font:inherit;cursor:pointer;}
.tzq-gcard:hover,.tzq-gcard:focus-within{border-color:var(--tzq-gold);outline:none;box-shadow:0 0 0 1px var(--tzq-gold);}
.tzq-grow{display:flex;align-items:center;gap:8px;}
.tzq-grow h3{margin:0;font-size:15px;}
.tzq-gcard b{font-size:16px;}
.tzq-gdesc{color:var(--ink2,#3f444b);font-size:13px;line-height:1.4;}
.tzq-gbest{font:600 22px ui-monospace,'IBM Plex Mono',monospace;}
.tzq-gbest small{font:500 12px var(--ui-font,system-ui,sans-serif);color:var(--ink3,#626973);}
.tzq-gmeta{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;color:var(--ink3,#626973);}
.tzq-gplay{justify-self:stretch;padding:9px 14px;font-size:14.5px;}
.tzq-games{grid-auto-rows:auto;}
.tzq-gcard{grid-row:span 7;grid-template-rows:subgrid;row-gap:8px;}
@supports not (grid-template-rows:subgrid){.tzq-gcard{grid-row:auto;}}
.tzq-gbests{display:flex;gap:14px;flex-wrap:wrap;align-items:baseline;}
.tzq-gbest2{font-size:16px;color:var(--ink2,#3f444b);}
.tzq-wq{display:inline-block;background:var(--tzq-goldp);color:#8a6d12;border-radius:10px;padding:1px 8px;font-size:12px;font-weight:600;}
:root[data-tz-mode="dark"] .tzq-wq{color:var(--tzq-gold);}
.tzq-range{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--parchment,#fff);border:2px solid var(--ink,#17191c);border-radius:12px;padding:10px 14px;}
.tzq-range.whole{border-color:var(--tzq-gold);background:var(--tzq-goldp);}
.tzq-rlab{font-weight:600;font-size:15px;}
.tzq-rbox{font:600 16px var(--ui-font,system-ui,sans-serif);color:var(--ink,#17191c);background:var(--parchment,#fff);border:1.5px solid var(--ink2,#3f444b);border-radius:9px;padding:7px 12px;cursor:pointer;max-width:100%;text-align:left;}
.tzq-rbox:hover,.tzq-rbox:focus-visible{border-color:var(--tzq-gold);box-shadow:0 0 0 2px var(--tzq-gold);outline:none;}
.tzq-rnote{flex:1 1 260px;font-size:12.5px;color:var(--ink2,#3f444b);}
.tzq-gmode{justify-self:start;}
.tzq-gmode button{padding:6px 11px;font-size:12.5px;}
.tzq-spark{display:flex;align-items:flex-end;gap:3px;height:46px;border-bottom:1px solid var(--border,rgba(0,0,0,.15));padding-bottom:1px;}
.tzq-spark i{flex:1;max-width:18px;background:var(--ink2,#3f444b);border-radius:3px 3px 0 0;min-height:2px;opacity:.7;}
.tzq-spark i.best{background:var(--tzq-gold);opacity:1;}
.tzq-spark.tzq-empty{align-items:center;justify-content:center;font-size:12.5px;color:var(--ink3,#626973);border-bottom-style:dashed;}
.tzq-hcols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:12px;align-items:start;}
@media(max-width:820px){.tzq-hcols{grid-template-columns:minmax(0,1fr);}}
.tzq-hcard{background:var(--parchment,#fff);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:12px;padding:14px;display:grid;gap:10px;min-width:0;}
.tzq-badges{display:flex;gap:8px;flex-wrap:wrap;}
.tzq-badge{display:flex;align-items:center;gap:8px;background:var(--parchment,#fff);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:22px;padding:4px 12px 4px 5px;font-size:13px;}
.tzq-badge i{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--tzq-goldp);color:#8a6d12;font-style:normal;font-size:11.5px;font-weight:600;}
:root[data-tz-mode="dark"] .tzq-badge i{color:var(--tzq-gold);}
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
`;
  document.head.appendChild(st);
}

let wired = false;
function init(c) {
  cfg = Object.assign(cfg, c || {});
  if (wired) return; wired = true;
  window.addEventListener('keydown', onKey, true);
}

window.TehfizPuzzles = {
  init, start, close, isOpen, pickPortion, pickOpen, home, closeHome, homeOpen, toggle,
  portionOfJuz: (j) => {   // the memorised part of a juz (all of it when nothing there is memorised or there is no map)
    const m = mapStr(), hs = juzHalves(j), mem = m ? hs.filter((h) => m[h] !== '-') : [];
    const sel = new Set(mem.length ? mem : hs);
    return toRange(sel, [], 'Juz ' + j + (mem.length && mem.length < hs.length ? ' · memorised part' : ''));
  },
  hasMap: () => !!mapStr(),
  defaultPortion: () => { const m = mapStr(); return m ? toRange(quickSet('mem', m), [], 'All memorised') : null; },
  kinds: () => Object.keys(KINDS),
  best: bestOf,
  version: VERSION,
  _twins: (m) => { TW = m; },   // for tests
  _state: () => G && { kind: G.kind, n: G.n, score: G.score, done: !!G.done, busy: G.busy, cur: G.cur && { v: G.cur.v && { s: G.cur.v.s, a: G.cur.v.a, page: G.cur.v.page, line: G.cur.v.line }, done: G.cur.done, res: G.cur.res, cue: G.cur.cue && G.cur.cue.abs, nxt: G.cur.nxt && G.cur.nxt.abs, answer: G.cur.answer && G.cur.answer.abs, none: G.cur.none, opts: G.cur.opts && G.cur.opts.map((o) => o.abs), error: G.cur.error } },   // for tests
};
})();
