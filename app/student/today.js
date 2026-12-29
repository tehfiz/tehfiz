/* ═══════════════════════════════════════════════════════════════════════
   today.js — TehfizToday — td3
   td3: a lesson's marks are painted on the pages already there
   td2: headline(lesson) and showLesson(lesson), shared with the lesson cards
   Loaded by the student viewer only, from /app/student/today.js?v=td6.
   td6 (0036): the next lesson shows what to prepare first, then the day, or
   that no day is set yet

   "Today": the screen the student app opens on once someone is signed in
   (mock-ups approved by Emad, 23 Dec 2026). What to practise, the next lesson
   and the last one, with the mushaf one tap away. The cards follow the record:

     student with a teacher   practice due, next lesson, last lesson
     a parent's child         lessons first, in the child's name; what is due is
                              shown, but practising is the child's own (Emad),
                              unless the parent started the record: that one has
                              no code to sign in with, so it is practised here
     on their own             practice due, what to memorise next, find a teacher
     nothing marked, no       two steps: mark what they know, find a teacher
     teacher
     no lessons yet           "You're in"

   It covers everything under the bar; the mushaf stays laid out behind it
   (hidden from sight, focus and screen readers), so going there is instant.
   body.tdy-on = Today is showing. The class is set before first paint by a
   small script under the bar in index.html, which must agree with wanted().

   Anything that moves the mushaf (navigateToVerse, jumpToPageFromInput,
   goToJuz) leaves Today first. A practice started here comes back here.

   Settings → General → "Opens on": tehfiz_open_on = 'mushaf', or nothing
   for Today. Never in teacher review, never signed out.

   Self-contained: window.TehfizToday, DOM #tdyRoot (#tdySeg, #tdyHome are in
   the bar), CSS .tdy-. Uses TehfizClaim, TehfizLearner, TehfizJourney,
   TehfizPractice, TehfizPuzzles, TehfizMap, TehfizHeader.icon and the app's
   savedSessions / activeSessions.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const VERSION = 'td6';
const KEY_OPEN = 'tehfiz_open_on';
const SPOTS_SHOWN = 3;

const $ = (id) => document.getElementById(id);
const esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = () => window.TehfizLearner || null;
const J = () => window.TehfizJourney || null;
const P = () => window.TehfizPractice || null;

let on = document.body.classList.contains('tdy-on');
let wasIn = null, backAfter = false, touring = false, sig = '';

function signedIn() {
  const c = window.TehfizClaim;
  return !!(c && c.isPaired()) && !(window.TehfizReview && window.TehfizReview.active());
}
function openOn() { try { return localStorage.getItem(KEY_OPEN) === 'mushaf' ? 'mushaf' : 'today'; } catch { return 'today'; } }
function wanted() { return signedIn() && openOn() === 'today'; }

/* ── who the page is about ──────────────────────────────────────────────── */
function who() {
  const r = L() && L().current ? L().current() : null;
  const parent = !!r && r.kind !== 'self';
  return { r, parent, watch: parent && r.kind === 'linked', n: parent ? r.label : '', alone: !!r && !r.teachers };
}

/* ── show / hide ────────────────────────────────────────────────────────── */
function paintBar() {
  const s = $('tdySeg'), h = $('tdyHome'), ok = signedIn();
  if (s) s.hidden = !(ok && on);
  if (h) h.hidden = !ok || on;
  document.body.classList.toggle('tdy-signed', ok);
}
function place() {
  const bar = $('topbar'), root = $('tdyRoot');
  if (bar && root && on) root.style.top = Math.round(bar.getBoundingClientRect().bottom) + 'px';
}
function setOn(v) {
  on = v;
  document.body.classList.toggle('tdy-on', on);
  const root = $('tdyRoot');
  if (root) root.hidden = !on;
  paintBar(); place();
  if (window.TehfizHeader && window.TehfizHeader.fit) window.TehfizHeader.fit();
}
/* user: they asked for it (a button or a key), so focus goes with them. */
function show(user) {
  if (!signedIn() || touring) return;
  backAfter = false;
  if (P() && P().isOpen()) P().close();
  if (typeof autoScrollState !== 'undefined' && autoScrollState.active && typeof stopAutoScroll === 'function') stopAutoScroll();
  if (typeof isMobileUI === 'function' && isMobileUI() && typeof panelOpen !== 'undefined' && panelOpen) togglePanel();
  if (typeof hideTooltip === 'function') hideTooltip();
  const again = on;
  setOn(true);
  render(true);
  const root = $('tdyRoot');
  if (root && !again) root.scrollTop = 0;
  if (root && user) root.focus({ preventScroll: true });
}
function hide(user) {
  if (!on) return;
  setOn(false);
  if (user) { const h = $('tdyHome'); if (h) h.focus({ preventScroll: true }); }
}
/* Only what the student set off: the wrappers around the app's own movers. */
['navigateToVerse', 'jumpToPageFromInput', 'goToJuz'].forEach((name) => {
  const f = window[name];
  if (typeof f !== 'function') return;
  window[name] = function () { hide(); return f.apply(this, arguments); };
});

/* ── data ───────────────────────────────────────────────────────────────── */
function lastLesson() {
  const list = typeof savedSessions !== 'undefined' && savedSessions ? savedSessions : [];
  let best = null, bt = -1;
  list.forEach((s) => { const t = whenOf(s); if (t > bt) { bt = t; best = s; } });
  return best && { s: best, at: bt };
}
function whenOf(s) {
  let d = s.isoDate ? new Date(s.isoDate) : null;
  if ((!d || isNaN(d)) && s.dateYMD) { const [y, m, dd] = s.dateYMD.split('-').map(Number); d = new Date(y, m - 1, dd, 12); }
  if (!d || isNaN(d)) d = new Date(+s.id || 0);
  return isNaN(d) ? 0 : +d;
}
const dayNo = (t) => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
function agoDay(t) {
  const n = dayNo(Date.now()) - dayNo(t), d = new Date(t);
  if (n === 0) return 'Today';
  if (n === 1) return 'Yesterday';
  if (n > 1 && n < 7) return d.toLocaleDateString(undefined, { weekday: 'long' });
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
}
/* "00:31:20", "31:20" or "30 min" → minutes */
function minutes(x) {
  const s = String(x || '').trim(), c = s.split(':').map(Number);
  if (c.length > 1 && c.every((v) => !isNaN(v))) { const [h, m, sec] = c.length === 3 ? c : [0, c[0], c[1]]; return Math.round(h * 60 + m + sec / 60); }
  const m = /(\d+)\s*min/i.exec(s);
  return m ? +m[1] : 0;
}
/* What comes next on a map they mark themselves: the part marked New, else the
   first unmarked half page after the longest marked stretch, or, for someone
   working back from the end of the Quran, the surah before it. */
function nextPart(m) {
  const M = window.TehfizMap, pages = m && m.pages;
  if (!M || !M.valid(pages) || !/[orn]/.test(pages)) return null;
  const keys = (a, b) => { const k = M.halvesKeys(a, b); return { start: k[0], end: k[1], page: Math.floor(a / 2) + 1 }; };
  const s = M.summary(pages);
  if (s.newAt) return { now: true, ...keys(s.newAt.from, s.newAt.to) };
  let from = -1, to = -1;
  for (let i = 0; i < pages.length; i++) {
    if (pages[i] === '-') continue;
    let j = i; while (j + 1 < pages.length && pages[j + 1] !== '-') j++;
    if (j - i > to - from || from < 0) { from = i; to = j; }
    i = j;
  }
  if (to < pages.length - 1) return keys(to + 1, to + 1);
  if (from <= 0) return null;                                  // all of it
  const su = +M.halfKeys(from)[0].split(':')[0], before = Math.max(1, su - 1);
  const last = AYAH_COUNTS[before - 1];
  const hs = M.halvesForRange(before + ':1', before + ':' + last);
  const h0 = Array.isArray(hs) && hs.length ? hs[0] : from - 1;
  return { start: before + ':1', end: before + ':' + last, page: Math.floor(h0 / 2) + 1 };
}
function label(start, end) {
  const k = (x) => { const [s, a] = x.split(':').map(Number); return absVerse(s, a); };
  return P() ? P().labelFor(k(start), k(end)) : start + '–' + end;
}
function openRequest(r) {
  const q = r && L() && L().requests ? L().requests() : null;
  return q && q.find((x) => x.status === 'open' && x.student_id === r.id) || null;
}

/* ── the cards ──────────────────────────────────────────────────────────── */
const btn = (act, text, pri, extra) => '<button type="button" class="tdy-btn' + (pri ? ' pri' : '') + (extra ? ' ' + extra : '') + '" data-tdy="' + act + '">' + esc(text) + '</button>';
function card(id, kick, title, body, foot) {
  return '<section class="tdy-card" data-card="' + id + '">' + (kick ? '<p class="tdy-kick">' + esc(kick) + '</p>' : '') +
    '<h2>' + esc(title) + '</h2>' + (body || '') + (foot ? '<div class="tdy-foot">' + foot + '</div>' : '') + '</section>';
}
const p = (t) => '<p class="tdy-p">' + esc(t) + '</p>';

function practiceCard(w, due) {
  // td4: one go of practice at a time, as Practice itself says; what is left over in small text.
  const n = Math.min(due.n, due.each || due.n), rest = due.n - n, rows = due.list.slice(0, SPOTS_SHOWN);
  return card('practice', 'Practice', (w.parent ? w.n + ' has ' : 'You have ') + n + ' spot' + (n === 1 ? '' : 's') + (w.watch ? ' to practise today' : ' due today'),
    '<ul class="tdy-spots">' + rows.map((x) => '<li><span>' + esc(SURAH_NAMES[x.s - 1] + ' ' + x.a) + '</span>' +
      '<span class="tdy-ar" dir="rtl" lang="ar" data-spot="' + x.s + ':' + x.a + ':' + x.pos + '"></span></li>').join('') +
      (n > rows.length ? '<li class="tdy-more">and ' + (n - rows.length) + ' more</li>' : '') + '</ul>' +
      (rest ? p(rest + ' more waiting. They come up after ' + (n === 1 ? 'this one' : 'these') + '.') : '') +
      (w.watch ? p('Practice is on ' + w.n + '’s own sign-in, with the code ' + w.r.code + ' and their PIN.') : ''),
    w.watch ? '' : btn('practise', 'Start practice', true, 'wide'));
}
function nextCard(w) {
  const j = J(), kick = w.parent ? w.n + '’s next lesson' : 'Next lesson';
  const st = j ? j.status() : 'error';
  if (st === 'loading') return card('next', kick, 'Loading…');
  if (st === 'error') return card('next', kick, 'Could not load it', p('Check your connection.'), btn('retry', 'Try again'));
  const up = j.next();
  if (!up.length) return card('next', kick, 'Not set yet', p((w.parent ? w.n + '’s' : 'Your') + ' teacher will set the day and what to prepare.'));
  return up.slice(0, 2).map((l, i) => card('next' + i, kick + (up.length > 1 && l.teacher ? ' with ' + l.teacher : ''), l.planned ? 'What to prepare' : l.day + ', ' + l.time,
    l.rows + (l.planned ? '<p class="tdy-p tdy-day">' + esc(l.at ? l.day + ', ' + l.time : 'No day set yet') + '</p>' : ''))).join('');
}
/* "Monday, 30 min, 2 mistakes" */
function headline(s) {
  const m = minutes(s.duration), k = (s.mistakes || []).length;
  return [agoDay(whenOf(s)), m ? m + ' min' : '', k ? k + ' mistake' + (k === 1 ? '' : 's') : 'no mistakes'].filter(Boolean).join(', ');
}
function lastCard(w, last) {
  const kick = w.parent ? w.n + '’s last lesson' : 'Last lesson';
  if (!last) {
    return card('last', kick, 'No lessons yet', p(w.parent
      ? 'After the first lesson you’ll see what ' + w.n + ' recited and any mistakes, marked on the page.'
      : 'After your first lesson you’ll see what you recited and any mistakes, marked on the page.'));
  }
  const s = last.s;
  const name = typeof sessionNameOf === 'function' ? sessionNameOf(s) : '';
  return card('last', kick, headline(s),
    name ? p(name) : '', btn('page', 'Show on the page') + btn('lessons', 'All lessons'));
}
function ownNextCard(map) {
  const x = nextPart(map);
  if (!x) return '';
  return card('own', x.now ? 'Memorising now' : 'Memorising next', label(x.start, x.end),
    p('Page ' + x.page + '. ' + (x.now ? 'It’s marked as the new part.' : 'The next part that isn’t marked as memorised yet.')),
    '<button type="button" class="tdy-btn" data-tdy="own" data-p="' + x.page + '">Open the page</button>');
}
const OWN = {
  book: '<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>',
};
const icon = (n, s) => (OWN[n] ? '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + OWN[n] + '</svg>'
  : window.TehfizHeader.icon(n, s));
function links(rows) {
  return '<div class="tdy-links">' + rows.filter(Boolean).map(([act, ic, t, s]) => '<button type="button" data-tdy="' + act + '">' +
    icon(ic, 20) + '<span><b>' + esc(t) + '</b><small>' + esc(s) + '</small></span>' + icon('next', 16) + '</button>').join('') + '</div>';
}
function teacherLink(w) {
  const q = openRequest(w.r);
  return ['request', 'account', 'Find a teacher', q ? 'Request sent on ' + new Date(q.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })
    : w.parent ? 'Someone to listen to ' + w.n + ' regularly' : 'Someone to listen to you regularly'];
}
function setupHtml(w) {
  const n = w.n, q = openRequest(w.r);
  const step = (i, t, s, b) => '<section class="tdy-card tdy-step"><span class="tdy-num" aria-hidden="true">' + i + '</span><div><h2>' + esc(t) + '</h2>' + p(s) + b + '</div></section>';
  return [
    step(1, w.parent ? 'Mark what ' + n + ' knows' : 'Mark what you know',
      'Tap the juz, surahs or pages already memorised. Practice and puzzles then stay within them.',
      btn('journey', w.parent ? 'Mark what ' + n + ' knows' : 'Mark what you know', true)) +
    step(2, 'Find a teacher', q ? 'Your request is in. We’ll email you when we’ve found someone.'
        : 'Tell us the times that suit you.' + (w.parent ? ' We reply to you, never to ' + n + '.' : ''),
      btn('request', q ? 'See the request' : 'Ask for a teacher') +
      '<button type="button" class="tdy-a" data-tdy="have">' + esc(w.parent ? n + ' already has a teacher' : 'I already have a teacher') + '</button>'),
    links([['mushaf', 'book', 'Read the mushaf', 'You can start straight away']]),
  ];
}

function pageHtml() {
  const w = who(), date = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  const map = J() ? J().map() : null, last = lastLesson(), st = J() ? J().status() : 'error';
  const due = P() && P().due ? P().due() : { n: 0, list: [], next: null };
  let title = w.parent ? w.n + '’s day' : 'Today', sub = date, a, b;

  if (w.alone && !last && !map && st === 'ok') {
    title = w.parent ? 'Set up ' + w.n + '’s record' : 'Set up your record'; sub = 'Two steps, in either order';
    [a, b] = setupHtml(w);
  } else {
    const pr = due.n ? practiceCard(w, due) : '';
    const nx = w.alone ? (st === 'loading' ? '' : ownNextCard(map)) : nextCard(w);
    const ls = last || !w.alone ? lastCard(w, last) : '';
    const first = !w.alone && !last;
    if (first) { if (!w.parent) title = 'You’re in'; sub = w.parent ? 'Lessons will appear here' : 'Your teacher’s lessons will appear here'; }
    const idle = !due.n && !first && !w.watch ? ['practice', 'practice', 'Practice', practiceNote(due)] : null;
    const l = links(first
      ? [['newpart', 'book', 'Read the mushaf', J() && J().firstTarget() ? 'Opens on ' + (w.parent ? 'the' : 'your') + ' new lesson' : 'You can start straight away'],
         ['puzzles', 'puzzles', 'Puzzles', w.parent ? 'A game to play together' : 'Test yourself on what you know']]
      : [idle,
         w.parent ? ['journey', 'journey', w.n + '’s progress', w.alone ? 'What ' + w.n + ' has memorised' : 'What ' + w.n + ' has memorised, and the report']
                  : ['journey', 'journey', 'My journey', w.alone ? 'What you’ve memorised' : 'What you’ve memorised, and your report'],
         ['puzzles', 'puzzles', 'Puzzles', w.parent ? 'A game to play together' : 'Test yourself on what you know'],
         w.alone ? teacherLink(w) : null]);
    if (w.parent) { a = nx + ls; b = pr + l; } else { a = pr + l; b = nx + ls; }
    return frame(title, sub, a, b, w.parent ? '' : ' lessons-mid');
  }
  return frame(title, sub, a, b, '');
}
function practiceNote(due) {
  if (due.next == null) return 'Go over any part from memory';
  const n = dayNo(due.next) - dayNo(Date.now());
  return 'Nothing due today. Next: ' + (n <= 1 ? 'tomorrow' : new Date(due.next).toLocaleDateString(undefined, { weekday: 'long', ...(n > 6 ? { day: 'numeric', month: 'long' } : {}) }));
}
/* Two columns when there is room, one below. In one column a student reads
   practice, lessons, then the links; .lessons-mid puts the links last. */
function frame(title, sub, a, b, cls) {
  return '<div class="tdy-in"><header><h1 id="tdyTitle">' + esc(title) + '</h1><p>' + esc(sub) + '</p></header>' +
    '<div class="tdy-cols' + cls + '"><div class="tdy-col">' + a + '</div><div class="tdy-col">' + b + '</div></div></div>';
}

/* ── the words of a spot ────────────────────────────────────────────────── */
const words = new Map();
async function fillArabic() {
  const els = Array.from(document.querySelectorAll('#tdyRoot [data-spot]'));
  await Promise.all(els.map(async (el) => {
    const k = el.dataset.spot;
    if (!words.has(k)) {
      try {
        const [s, a, pos] = k.split(':').map(Number), key = s + ':' + a, pg = window.TehfizMap.halvesForRange(key, key);
        const p0 = Math.floor((Array.isArray(pg) && pg.length ? pg[0] : 0) / 2) + 1;
        for (const q of [p0, p0 + 1, p0 - 1]) {
          if (q < 1 || q > 604) continue;
          const d = await fetchPageCached(q), v = ((d && d.verses) || []).find((x) => x.verse_key === key);
          if (!v) continue;
          const ws = (v.words || []).filter((x) => x.char_type_name === 'word');
          const from = Math.min(Math.max(0, pos - 1), Math.max(0, ws.length - 1)), part = ws.slice(from, from + 4);
          // drawn in the mushaf's own page fonts, as on the page; a word they can't draw means the reference alone
          const g = part.map((x) => ({ c: x.code_v2 || '', p: x.v2_page || x.page_number || q }));
          await loadQcfFonts([...new Set(g.map((x) => x.p))]);
          if (!g.length || !g.every((x) => x.c && loadedQcfFonts.has('qcf-p' + x.p + '-v2'))) return;
          const more = from + 4 < ws.length ? ' …' : '';
          words.set(k, '<span class="tdy-sr">' + esc(part.map((x) => x.text_uthmani || '').join(' ') + more) + '</span><span aria-hidden="true">' +
            g.map((x) => '<span style="font-family:\'qcf-p' + x.p + '-v2\'">' + esc(x.c) + '</span>').join(' ') + more + '</span>');
          break;
        }
      } catch { return; }                                    // no connection: the reference alone
    }
    if (words.has(k)) el.innerHTML = words.get(k);
  }));
}

/* ── render ─────────────────────────────────────────────────────────────── */
function render(force) {
  const root = $('tdyRoot');
  if (!root || !on) return;
  let h;
  try { h = pageHtml(); } catch (e) { console.error('TehfizToday', e); hide(); return; }
  if (!force && h === sig) return;                           // nothing changed: leave focus and scroll alone
  sig = h;
  const act = root.contains(document.activeElement) && document.activeElement !== root ? document.activeElement.dataset.tdy : null;
  const y = root.scrollTop;
  root.innerHTML = h;
  root.scrollTop = y;
  if (act) { const b = root.querySelector('[data-tdy="' + act + '"]'); if (b) b.focus({ preventScroll: true }); }
  fillArabic();
}
/* Something under it changed: signed in or out, another record, a new lesson. */
let queued = false, lastCode = '';
function refresh() {
  if (queued) return;
  queued = true;
  setTimeout(() => {
    queued = false;
    const now = signedIn();
    if (wasIn !== null && now !== wasIn) {
      if (!now) hide();
      else if (wanted() && !(P() && P().isOpen())) show();
    } else if (!now && on) hide();
    wasIn = now;
    paintBar();
    const w = who(), code = now ? window.TehfizClaim.code() : '';
    if (code && lastCode && code !== lastCode && P() && P().syncNow) P().syncNow();   // another child: their spots from their own phone
    lastCode = code;
    if (now && w.alone && L().loadRequests && L().requests() === null) L().loadRequests();
    render();
  }, 0);
}

/* ── taps ───────────────────────────────────────────────────────────────── */
async function lessonOnPage() { const x = lastLesson(); if (x) return showLesson(x.s); }
async function showLesson(ls) {
  hide(true);
  activeSessions = [ls];
  recompute(); updatePanel(); renderSessionsList();
  const m = [...activeMistakes].sort((a, b) => a.surah - b.surah || a.ayah - b.ayah)[0];
  if (m) return markedAt(m.surah, m.ayah, m.wordPos || null);
  const g = (ls.segments || []).map((r) => segOrdered(r)).find((r) => r.startKey);
  if (g) { const [s, a] = g.startKey.split(':').map(Number); return markedAt(s, a, null); }
  rerender();
}
/* The marks go onto the pages already drawn; navigateToVerse loads the juz if
   the verse isn't on one of them. */
async function markedAt(s, a, pos) {
  paintMarks();
  await juzIdle();
  await window.navigateToVerse(s, a, pos);
}
function allLessons() { hide(true); if (typeof revealSessions === 'function') revealSessions(); }
function onClick(e) {
  const g = e.target.closest('[data-tjy="go"]');
  if (g && J()) return J().go(g);
  const t = e.target.closest('[data-tdy]');
  if (!t) return;
  const a = t.dataset.tdy, w = who();
  if (a === 'today') return show(true);
  if (a === 'mushaf') return hide(true);
  if (a === 'practise') { hide(); backAfter = P().startDue(); if (!backAfter) show(); return; }
  if (a === 'practice') return P().home();
  if (a === 'page') return lessonOnPage();
  if (a === 'lessons') return allLessons();
  if (a === 'journey') return J().open();
  if (a === 'puzzles') return window.TehfizPuzzles && window.TehfizPuzzles.home();
  if (a === 'own') return mzGoMadinahPage(+t.dataset.p);
  if (a === 'newpart') { const x = J().firstTarget(); if (x) J().goTo(x); else hide(true); return; }
  if (a === 'retry') return J().refresh();
  if (a === 'request') return L().openFor('request', w.r.id);
  if (a === 'have') return L().openFor('addteacher', w.r.id);
}

/* The page's own keys (zoom, auto-scroll, arrows) are for the mushaf: while
   Today shows, they do nothing, and the arrows scroll Today itself. */
const PASS = ['find', 'settings', 'journey', 'practice', 'puzzles', 'today'];
function onKey(e) {
  if (!on || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target;
  if (t && t.closest && t.closest('input,textarea,select')) return;
  if (document.querySelector('.modal-bg.open,.tcl-overlay.tcl-on,#ttrRoot.ttr-on,dialog[open]')) return;
  if (Array.from(document.querySelectorAll('[aria-modal="true"]')).some((x) => x.getClientRects().length)) return;
  const k = e.key.length === 1 && /[A-Z]/.test(e.key) ? 'Shift+' + e.key : e.key;
  const hit = window.TehfizKeys ? window.TehfizKeys.list().find((x) => x.key === k) : null;
  if (hit && PASS.includes(hit.id)) return;
  if (hit && hit.id === 'goto') { hide(); return; }
  if (e.key === '?') return;
  if (/^(Arrow|Page|Home|End)/.test(e.key) || e.key === ' ') {
    const root = $('tdyRoot');
    if (root && !root.contains(t)) root.focus({ preventScroll: true });
    e.stopPropagation();
  } else if (e.key.length === 1) e.stopPropagation();
}

/* ── Settings → General ─────────────────────────────────────────────────── */
function paintSetting() {
  const el = $('openOnChoice');
  if (!el) return;
  const cur = openOn();
  el.innerHTML = [['today', 'Today', 'Practice and lessons'], ['mushaf', 'Mushaf', 'Straight to the page']].map(([id, n, s]) =>
    '<button type="button" class="tz-theme-opt' + (id === cur ? ' on' : '') + '" data-tdyopen="' + id + '" aria-pressed="' + (id === cur) + '">' +
      '<span class="tz-theme-name">' + n + '<small>' + s + '</small></span></button>').join('');
}

/* ── css ────────────────────────────────────────────────────────────────── */
function css() {
  const st = document.createElement('style'); st.id = 'tdyCss';
  st.textContent = `
#tdyRoot{position:fixed;left:0;right:0;top:56px;bottom:0;z-index:130;overflow-y:auto;overscroll-behavior:contain;background:var(--parchment);color:var(--ink);
  font-family:var(--ui-font);outline:none;container-type:inline-size;}
#tdyRoot[hidden]{display:none;}
.tdy-in{max-width:1080px;margin:0 auto;padding:18px max(12px,env(safe-area-inset-right)) max(24px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));}
.tdy-in header{padding:0 4px 12px;}
.tdy-in h1{font-size:24px;line-height:1.25;font-weight:600;overflow-wrap:anywhere;}
.tdy-in header p{font-size:14px;color:var(--ink3);margin-top:2px;}
.tdy-cols,.tdy-col{display:flex;flex-direction:column;gap:12px;min-width:0;}
/* one column: practice, lessons, then the links */
.tdy-cols.lessons-mid .tdy-col{display:contents;}
.tdy-cols.lessons-mid .tdy-links{order:1;}
@container (min-width:760px){
  .tdy-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start;}
  .tdy-cols.lessons-mid .tdy-col{display:flex;gap:14px;}
  .tdy-col{gap:14px;}
}
.tdy-card{background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:8px;min-width:0;}
.tdy-card h2{font-size:18px;line-height:1.3;font-weight:600;overflow-wrap:anywhere;}
.tdy-kick{font-size:13px;line-height:1.4;color:var(--ink3);}
.tdy-p{font-size:15px;line-height:1.45;color:var(--ink2);}
.tdy-foot{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;}
.tdy-btn{min-height:46px;padding:0 16px;border:1px solid var(--border2);border-radius:10px;background:var(--surface);color:var(--ink);font:600 15px var(--ui-font);cursor:pointer;}
.tdy-btn:hover{background:var(--parchment2);}
.tdy-btn.pri{background:var(--gold);border-color:var(--gold);color:var(--on-gold);}
.tdy-btn.pri:hover{opacity:.9;}
.tdy-btn.wide{flex:1;}
.tdy-a{display:block;min-height:44px;padding:0;border:0;background:none;color:var(--ink);font:400 15px var(--ui-font);text-decoration:underline;text-underline-offset:2px;cursor:pointer;text-align:left;}
#tdyRoot :is(button):focus-visible,#tdySeg button:focus-visible{outline:2px solid var(--gold-ink);outline-offset:2px;}
.tdy-spots{list-style:none;}
.tdy-spots li{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--border);font-size:14px;color:var(--ink2);}
.tdy-spots li>span:first-child{flex:none;}
.tdy-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}
.tdy-ar{position:relative;font-size:22px;line-height:1.75;min-height:38px;min-width:0;color:var(--ink);text-align:right;}
.tdy-card .tjy-kv{font-size:15px;}
.tdy-card .tjy-mut{font-size:14px;color:var(--ink2);}
.tdy-day{border-top:1px solid var(--border);padding-top:10px;}
.tdy-links{background:var(--surface);border:1px solid var(--border);border-radius:14px;overflow:hidden;}
.tdy-links button{width:100%;min-height:60px;display:flex;align-items:center;gap:14px;padding:8px 16px;border:0;background:none;color:var(--ink);font-family:var(--ui-font);text-align:left;cursor:pointer;}
.tdy-links button+button{border-top:1px solid var(--border);}
.tdy-links button:hover{background:var(--parchment2);}
.tdy-links button:focus-visible{outline-offset:-3px!important;}
.tdy-links button>span{flex:1;min-width:0;display:flex;flex-direction:column;}
.tdy-links b{font-size:15px;font-weight:600;line-height:1.35;overflow-wrap:anywhere;}
.tdy-links small{font-size:13px;line-height:1.4;color:var(--ink3);}
.tdy-links svg{flex:none;}
.tdy-step{flex-direction:row;gap:14px;}
.tdy-step>div{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:8px;}
.tdy-num{width:28px;height:28px;flex:none;border:2px solid var(--ink);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:600;line-height:1;}
@media print{#tdyRoot{display:none!important;}}
`;
  document.head.appendChild(st);
}

/* ── start ──────────────────────────────────────────────────────────────── */
function mount() {
  css();
  const r = document.createElement('main');
  r.id = 'tdyRoot'; r.tabIndex = -1; r.hidden = true;
  r.setAttribute('aria-labelledby', 'tdyTitle');
  document.body.appendChild(r);
  r.addEventListener('click', onClick);
  ['tdySeg', 'tdyHome'].forEach((id) => { const b = $(id); if (b) b.addEventListener('click', onClick); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-tdyopen]');
    if (!b) return;
    try { if (b.dataset.tdyopen === 'mushaf') localStorage.setItem(KEY_OPEN, 'mushaf'); else localStorage.removeItem(KEY_OPEN); } catch {}
    paintSetting();
  });
  paintSetting();
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', place);
  ['tehfiz-plan', 'tehfiz-record', 'tehfiz-practice', 'tehfiz-clock'].forEach((ev) => window.addEventListener(ev, refresh));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  setInterval(() => { if (on && !document.hidden) render(); }, 60000);     // a lesson time or midnight passing
  /* Practice runs on the mushaf. However it was started, Today steps aside;
     started from Today, it comes back here when it ends. */
  let prac = false;
  new MutationObserver(() => {
    const now = document.body.classList.contains('tzp-on');
    if (now === prac) return;
    prac = now;
    if (now) { if (on) { backAfter = true; hide(); } }
    else if (backAfter) { backAfter = false; setTimeout(() => { if (!(P() && P().isOpen())) show(true); }, 0); }
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  wasIn = signedIn(); lastCode = wasIn ? window.TehfizClaim.code() : '';
  if (wanted()) show(); else setOn(false);
}
/* The tour points at the bar and the panels, so it runs on the mushaf. */
let wasOn = false;
function tour(running) {
  if (running) { wasOn = on || wanted(); hide(); touring = true; }
  else { touring = false; if (wasOn) show(); }
}

window.TehfizToday = { show: () => show(true), hide: () => hide(true), toggle: () => (on ? hide(true) : show(true)), isOn: () => on,
  wanted, refresh, tour, allLessons, headline, showLesson, version: VERSION, _nextPart: nextPart };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(mount, 0)); else mount();
})();
