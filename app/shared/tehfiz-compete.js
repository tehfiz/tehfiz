/* ═══════════════════════════════════════════════════════════════════════════
   tehfiz-compete.js — competitive mode of Tehfiz Puzzles — cp10 (27 Dec 2026)

   cp10: the page starts in compete.json follow the mushaf as it is shown (tehfiz-shared.js s39). src/competeData.js
   must hold the same.

   Emad, 22 and 25 Dec: Puzzles has two modes, Casual (the four puzzles, any
   range) and Compete: whole Quran only, questions from all four puzzles mixed.
   · Blitz: 2 minutes (cp3, was 3). Right: 1,000, plus 100 for each right answer before it
     in the run, up to 500. Wrong: −500 (never below 0), so guessing does not
     pay. A question can be skipped; that ends the run.
   · Arcade: three strikes (a wrong answer, or no answer in time). Right: 1,000,
     plus up to 500 for the time left. A level up every 8 right answers takes
     10% off the time of the questions after it, down to 40% of the full time.
     A question's time is its puzzle's base plus a quarter second for each word
     on the screen (BASE), so long ayahs are not harder for being long. The
     numbers are first guesses: Admin → Puzzles shows how long answers really
     take here (mode 'blitz' / 'arcade'), and they can be set from that.
   Both: each four questions are one of every puzzle in random order, so no two
   players get an easier mix. The clock runs only while a question is open: not
   while the next one loads, nor while the answer is read. It does run while the
   page is in the background. Spot the Spot takes turns, by page and by surah and
   ayah (cp3), and closer scores more. In
   Blitz a guess only adds its points: never wrong, and the run is left as it is.
   In Arcade within 13 pages (half the points) is right, and there are 5,000 Spot
   points: a guess takes off what it missed, and running out is the strike (cp2).
   The look (cp3, Emad wanted Compete to look nothing like Casual): the page is
   the clock. A round fills the screen with the mode's colour, which drains away
   with the time over a pattern of eight-pointed stars; the Compete home is the
   same pattern at night. Its milestones and shared pictures have the look too (cp4). Clocks count real time, whatever the tab is doing.

   Plugs into tehfiz-puzzles.js (TehfizPuzzles.plug), which makes the questions,
   draws them, and keeps and sends the rounds. A round is G with comp:
   'blitz' | 'arcade'; G.kind is the puzzle of the question on screen. In the
   log a round is {kind: comp, whole: true, max: 0, items: [{k: puzzle, ok, …}]}.

   The rules are in tehfiz-compete-rules.js: a round's questions follow from its
   seed, and its score from the answers. Emad, 25 Dec, wants both of these:
   · Challenge link: /puzzles/#challenge=mode-seed-score-right. Whoever opens it
     gets the same questions and the score to beat. No name in it, nothing on the
     server. The questions could be known beforehand, so such a round is labelled
     'Challenge': never a best, never on the leaderboard.
   · Leaderboard (src/compete.js): for someone signed in, the seed comes from the
     server with a ticket, and the answers go back with it when the round ends;
     the server works the score out again. Nobody is listed until they say yes,
     under an alias made for them; only a Google account (an adult) may show its
     name. Without a connection or a sign-in a round is played all the same.
   · Badges (cp5, Emad): the first three of a week keep a star for it, given out by the server when the week is
     over; the first three of all time wear one for as long as they hold the place.
     cp6 (Emad): a pop-up with the picture when one is won (tell). And, since he looked for it there, Share on their own leaderboard row, and on every star of the badges box.
   CSS prefix .tzc-.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
if (!window.TehfizPuzzles || !TehfizPuzzles.plug) return;
const VERSION = 'cp10';
const R = window.TehfizCompeteRules; if (!R) return;
const { MIX, BLITZ_MS, RIGHT, STRIKES } = R, DATA_URL = '/app/shared/data/compete.json?v=cp10';
const AHEAD = 5, AT_ONCE = 3, TICKET_OLD = 3 * 3600e3;   // the server takes a ticket for 4 hours

TehfizPuzzles.plug((K) => {
const { E, fmt, sfx, COMP, KINDS } = K;

/* ── the clock ──────────────────────────────────────────────────────────── */
// The page's own clock stands still while a phone sleeps, the date's does not: the longer of the two counts.
const mark = () => ({ p: performance.now(), d: Date.now() });
const since = (m) => Math.max(0, performance.now() - m.p, Date.now() - m.d);
const open = (g) => !!(g.stage === 'play' && g.cur && g.cur.t0 && !g.cur.done);
const blitzLeft = (g) => Math.max(0, g.left - (open(g) ? since(g.cur.t0) : 0));
const askLeft = (g) => { const c = g.cur; return c && c.total ? Math.max(0, c.total - (c.done ? c.used : since(c.t0))) : 0; };
const level = (g) => R.level(g.right);

/* ── the server ─────────────────────────────────────────────────────────── */
const signed = () => { const p = K.player(); return p && p.token && location.protocol !== 'file:' ? p : null; };
async function api(what, body, q) {
  const p = signed(), r = await K.call(p && p.token, body, q, '/api/puzzles/compete/' + what), j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw Object.assign(new Error(j.error || 'no answer'), { status: r.ok ? 404 : r.status, code: j.code });
  return j;
}
/* cp8 (Emad: "Check the connection", and the connection was fine): what went wrong, in words. No status: nothing came back. */
function whyNot(e) {
  if (e.code === 'limit') { const d = new Date(); d.setUTCHours(24, 0, 0, 0); return 'Tehfiz cannot save any more today. It works again from ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + '.'; }
  if (e.status === 401) return 'Your sign-in has run out. Sign in again.';
  if (e.status) return `Something went wrong at Tehfiz, not with your connection. Try again in a little while. (${e.status})`;
  return navigator.onLine === false ? 'You are offline. Connect and try again.' : 'No answer from Tehfiz. Try again.';
}
const late = (ms) => new Promise((_, no) => setTimeout(() => no(new Error('late')), ms));

/* ── the questions: made ahead, in the order the seed gives them ────────── */
let ready = null, dataP = null;   // ready: an engine whose first questions are made while Compete is on the screen
const data = () => dataP || (dataP = fetch(DATA_URL).then((r) => { if (!r.ok) throw new Error('compete ' + r.status); return r.json(); }).then(R.read).catch((e) => { dataP = null; throw e; }));
const newSeed = () => [...crypto.getRandomValues(new Uint8Array(12))].map((b) => (b % 36).toString(36)).join('');
function engine(seed) {   // seed: a challenge's
  const range = K.whole();
  return { seed: seed || null, given: !!seed, ticket: null, who: (K.player() || {}).key || null, at: Date.now(), D: null, seq: null, prep: null, dealt: 0, range, geos: { page: K.geoOf(K.portionVerses(range), 'page'), ayah: K.geoOf(K.portionVerses(range), 'ayah') }, q: [], fly: 0, waits: [], over: false };
}
async function prepare(e) {
  try {
    const [D] = await Promise.all([data(), e.seed || !signed() || navigator.onLine === false ? null
      : Promise.race([api('start', {}), late(4000)]).then((j) => { if (R.SEED.test(j.seed)) { e.seed = j.seed; e.ticket = j.ticket; } }).catch(() => { /* played without the leaderboard */ })]);
    if (!e.seed) e.seed = newSeed();
    e.D = D; e.seq = R.sequence(e.seed, D);
  } catch (er) { e.prep = null; return; }
  fill(e);
}
function fill(e) {
  if (!e.seq) { if (!e.prep) e.prep = prepare(e); return; }
  while (e.q.length < AHEAD) e.q.push({ i: e.dealt++, st: 'new' });
  for (const x of e.q) { if (e.over || e.fly >= AT_ONCE) return; if (x.st === 'new') make(e, x); }
}
async function make(e, x) {
  x.st = 'busy'; e.fly++; x.c = null;
  // An ayah no question can be made of (none was found in testing) has spares; one that will not load is asked for again.
  const by = R.spotBy(x.i); x.by = by;
  for (let n = 0; n < 4 && !x.c && !e.over; n++) {
    const { k, v } = n ? e.seq.spare(x.i, n) : e.seq.at(x.i);
    const g = { kind: k, mode: k === 'where' ? by : null, range: e.range, pool: [v], force: v, rnd: R.rng(e.seed + '|o|' + x.i + '|' + n), used: new Set(), bad: new Set(), geo: e.geos[by], over: false };
    let c = null; try { c = await K.makeKind(g); } catch (er) { break; }
    if (c && !c.none) { x.c = c; x.k = k; x.v = v; x.sp = n; }
    else if (!(await K.verse(v, true).catch(() => null))) break;
  }
  e.fly--; x.st = x.c ? 'ok' : 'bad';
  e.waits.splice(0).forEach((r) => r());
  if (x.st === 'ok') fill(e);          // after a failure (offline) nothing more is asked for until a question is wanted
}
async function take(e) {               // the next question, or null when it cannot be loaded
  fill(e); if (!e.seq) await e.prep;
  if (e.over || !e.seq) return null;
  if (e.q[0].st === 'bad') e.q[0].st = 'new';
  fill(e);
  while (!e.over && (e.q[0].st === 'busy' || e.q[0].st === 'new')) await new Promise((r) => e.waits.push(r));
  if (e.over || e.q[0].st === 'bad') return null;
  const x = e.q.shift(); fill(e); return x;
}
const kill = (e) => { if (!e) return; e.over = true; e.waits.splice(0).forEach((r) => r()); };
const fits = (e) => e && !e.over && Date.now() - e.at < TICKET_OLD && e.who === ((K.player() || {}).key || null);
function warm() { if (!fits(ready)) { kill(ready); ready = engine(); fill(ready); } }

/* ── a round ────────────────────────────────────────────────────────────── */
function play(mode, vs) {   // vs: a challenge, {seed, score, right}
  if (!COMP[mode]) return;
  K.injectCss(); css(); K.dropPaused();
  const was = K.game(); if (was) { was.over = true; if (was.comp) stop(was); }
  if (!vs) warm();
  const e = vs ? engine(vs.seed) : ready; if (!vs) ready = null; fill(e);
  const p = K.prefs(); if (vs && p.tab !== 'compete') { p.tab = 'compete'; K.savePrefs(); }   // what they came for is what the home shows after
  const g = Object.assign(R.fresh(mode), { kind: 'where', mode: 'page', geo: e.geos.page, range: e.range, eng: e, vs: vs || null, items: [], answers: [], skipped: 0,
    cur: null, busy: false, stage: !vs && p.seen && p.seen[mode] ? 'count' : 'rules', at: Date.now(), who: K.codeNow(), pk: (K.player() || {}).key || null });
  K.setGame(g); K.mount();
  K.$('tzqGame').setAttribute('aria-label', COMP[mode].name);
  if (g.stage === 'count') countdown(g); else { K.draw(); sfx('page'); focus('[data-a="go"]'); }   // cp7: heard from the first tap
}
function countdown(g) {
  const p = K.prefs(); if (!(p.seen && p.seen[g.comp])) { p.seen = Object.assign({}, p.seen, { [g.comp]: 1 }); K.savePrefs(); }
  g.stage = 'count'; g.count = 3; K.draw(); sfx('tick', { vol: 1 });
  g.cd = setInterval(() => {
    if (K.game() !== g || g.over) { stop(g); return; }
    if (--g.count > 0) { K.draw(); sfx('tick', { vol: 1 }); return; }
    clearInterval(g.cd); g.cd = null; g.stage = 'play'; g.tk = setInterval(() => tick(g), 100); next(g);
  }, 700);
}
function stop(g) { clearInterval(g.cd); clearInterval(g.tk); clearTimeout(g.auto); g.cd = g.tk = g.auto = null; kill(g.eng); }
async function next(g) {
  clearTimeout(g.auto); g.auto = null;
  if (g.stage !== 'play' || g.busy || (g.cur && !g.cur.done && !g.cur.error)) return;
  if ((g.comp === 'arcade' && g.strikes >= STRIKES) || (g.comp === 'blitz' && g.left <= 0)) { finish(g); return; }
  g.busy = true;
  if (!g.eng.q[0] || g.eng.q[0].st !== 'ok') { g.cur = null; K.draw(); }
  const x = await take(g.eng);
  if (K.game() !== g || g.over || g.stage !== 'play') return;
  g.busy = false;
  if (!x) { g.cur = { error: true }; K.draw(); return; }
  g.kind = x.k; g.mode = x.by; g.geo = g.eng.geos[x.by]; g.cur = x.c; x.c.abs = x.v; g.said = null; x.c.sp = x.sp;
  if (g.comp === 'arcade') x.c.total = R.timeFor(x.k, x.v, g.right, g.eng.D, x.k === 'where' ? x.by : null);
  x.c.t0 = mark();
  K.draw(); sfx('page');
  const r = K.$('tzqGame'); if (r) r.scrollTop = 0;
}
function tick(g) {
  if (K.game() !== g || g.over) { stop(g); return; }
  if (!open(g)) return;
  const left = g.comp === 'blitz' ? blitzLeft(g) : askLeft(g), s = Math.ceil(left / 1000);
  if (left <= 0) { if (g.comp === 'blitz') timeUp(g); else settle(g, null); return; }
  if (s !== g.said) { g.said = s; if (s <= (g.comp === 'blitz' ? 10 : 5)) sfx('tick', { vol: 1 }); if (g.comp === 'blitz' && (s === 60 || s === 10)) say(s + ' seconds left'); }
  paint(g);
}

// A hidden tab's timers are slowed or stopped by the browser: back on it, the clock is right at once.
document.addEventListener('visibilitychange', () => { const g = K.game(); if (!document.hidden && g && g.comp && g.tk) tick(g); });
const timeUp = (g) => { g.left = 0; finish(g); };

/* Every answer comes through here. a: {ok, base, guess, pick}, or null when the time ran out.
   g.answers is what the server gets: [spare, pick, ms] for each question, as R.replay reads it. */
function settle(g, a) {
  const c = g.cur; if (!open(g)) return;
  const ms = Math.round(since(c.t0)), k = g.kind, v = k === 'flow' ? c.cue : k === 'twins' ? c.answer : c.v;
  if (g.comp === 'blitz' && ms >= g.left) { timeUp(g); return; }   // the page slept through the end of the clock
  if (c.total && ms >= c.total) a = null;
  const ok = !!(a && a.ok), lv = level(g);
  c.used = c.total ? Math.min(ms, c.total) : ms; c.done = true;
  g.answers.push([c.sp, a ? a.pick : null, c.used]);
  const miss = c.total && k === 'where' ? R.missed(a ? c.off : null) : null;
  const { extra, lost, struck } = R.apply(g, { ok, spot: k === 'where', miss, base: a ? a.base : 0, ms: c.used, total: c.total });
  const plain = g.comp === 'blitz' && k === 'where';   // Emad: in Blitz a Spot guess just adds its points
  c.fb = { ok, plain, late: !a, base: ok || plain ? a.base : 0, extra, lost, struck, miss, level: ok && g.comp === 'arcade' && level(g) > lv ? level(g) : 0 };
  g.items.push({ k, ref: v.s + ':' + v.a, guess: a ? a.guess : null, pts: c.fb.base + extra, ok: ok ? 1 : 0, ms: c.used, page: k === 'where' ? c.v.page : undefined });
  K.draw(); K.showResult();
  if (ok || !struck) sfx(ok ? (c.fb.level ? 'level' : k === 'ends' ? 'seal' : g.streak > 2 ? 'run' : 'right') : plain ? 'tap' : 'wrong'); if (struck) sfx('strike', ok ? { delay: 0.35 } : undefined);
  say(plain ? fmt(a.base) + ' points' : ok ? 'Right, ' + fmt(a.base + extra) + ' points' : (a ? 'Wrong' : 'Out of time')) ; if (struck) say((ok ? 'Right, but your Spot points ran out, strike ' : a ? 'Wrong, strike ' : 'Out of time, strike ') + g.strikes);
  if (ok && !struck) g.auto = setTimeout(() => { if (!g.ask) next(g); }, c.fb.level ? 1700 : k === 'where' ? 1500 : 900);
}
function pick(g, i) {
  const c = g.cur; if (!open(g) || g.ask || since(c.t0) < R.MIN_MS) return;   // a tap meant for the question before
  c.pick = i;
  settle(g, { ok: c.opts[i] === c.answer, base: RIGHT, guess: c.opts[i].s + ':' + c.opts[i].a, pick: g.kind === 'ends' ? c.opts[i].fam : c.opts[i].abs });
}
function pickPage(g, p) {
  const c = g.cur; if (!open(g) || g.ask || since(c.t0) < R.MIN_MS) return;
  const d = Math.abs(p - c.v.page);
  c.gp = p; c.off = d; c.res = {};
  if (K.juzOfPage(p) !== K.juzOfPage(c.v.page)) c.gj = K.juzOfPage(c.v.page);
  settle(g, { ok: R.near(d), base: R.spot(d), guess: 'p. ' + p, pick: p });
}
function pickAyah(g) {
  const c = g.cur; if (!open(g) || g.ask || !K.whereReady(c)) return;
  const p = K.absVerse(c.gs, c.ga); c.off = R.off('ayah', p, c.abs, g.eng.D); c.res = {};
  settle(g, { ok: R.near(c.off), base: R.spot(c.off), guess: c.gs + ':' + c.ga, pick: p });
}
function skip(g) {
  if (g.comp !== 'blitz' || !open(g) || g.ask) return;
  const ms = Math.round(since(g.cur.t0)); if (ms >= g.left) { timeUp(g); return; }
  g.answers.push([g.cur.sp, null, ms]); R.skip(g, ms); g.skipped++; g.cur.done = true; next(g);
}
function finish(g) {
  if (g.stage === 'end') return;
  stop(g); g.stage = 'end'; g.ask = false; g.busy = false; g.ended = true; g.prevBest = K.bestOf(g.comp, null, true);
  K.saveNew();
  g.done = true; g.cur = null; g.kind = g.comp;
  sendRound(g);
  K.draw();
  const best = g.vs ? g.score > g.vs.score : g.score > 0 && (g.prevBest == null || g.score > g.prevBest);
  sfx('count', { delay: 0.1 }); if (best || g.newMs.length) { sfx('best', { delay: 1.5 }); K.confetti(best ? 70 : 40); }
  say('Round over. ' + fmt(g.score) + ' points');
  const r = K.$('tzqGame'); if (r) r.scrollTop = 0;
  focus(K.popOn() ? '[data-a="mshare"]' : '[data-a="again"]');
}
// for the log (tehfiz-puzzles.js adds the id, the time and who)
const entry = (g) => ({ kind: g.comp, mode: null, label: g.vs ? 'Challenge' : 'Whole Quran', whole: true, score: g.score, max: 0, right: g.right, run: g.best, full: !!g.ended });

/* ── the leaderboard ────────────────────────────────────────────────────── */
/* g.rk: what became of the round: {st: 'send' | 'ok' | 'no', r: the server's answer, why}. */
/* cp9: a round that could not be sent is kept here, for as long as its ticket is good, and goes the next time the
   Competitive home or its end screen is reached. */
const KEEP_MS = 29 * 3600e3, keepKey = () => 'tehfiz_puzzle_comp_send:' + ((signed() || {}).key || '');
const kept = () => { try { return JSON.parse(localStorage.getItem(keepKey()) || '[]').filter((x) => x && x.ticket && Date.now() - x.at < KEEP_MS); } catch (e) { return []; } };
const setKept = (l) => { try { if (l.length) localStorage.setItem(keepKey(), JSON.stringify(l.slice(-20))); else localStorage.removeItem(keepKey()); } catch (e) { /* full, or private */ } };
const unkeep = (t) => { const l = kept(); if (l.some((x) => x.ticket === t)) setKept(l.filter((x) => x.ticket !== t)); };
function keepRound(g) { if (signed() && !kept().some((x) => x.ticket === g.eng.ticket)) setKept(kept().concat({ ticket: g.eng.ticket, mode: g.comp, answers: g.answers, at: Date.now() })); }
let sendingKept = false;
async function sendKept() {   // true: something new is on the server
  if (sendingKept || !signed()) return false;
  sendingKept = true; let did = false; const who = keepKey();
  for (const x of kept()) {
    if (keepKey() !== who) break;
    try { const r = await api('finish', { ticket: x.ticket, mode: x.mode, answers: x.answers }); if (keepKey() !== who) break; setMe(r.me); did = true; }
    catch (e) { if (!e.status || e.status >= 500 || e.status === 401 || e.status === 429) break; }   // still not now
    unkeep(x.ticket);
  }
  sendingKept = false; return did;
}
async function sendRound(g) {
  if (g.vs || !g.score) return;
  if (!g.eng.ticket) { g.rk = { st: signed() ? 'off' : 'guest' }; return; }
  g.rk = { st: 'send' };
  try { g.rk = { st: 'ok', r: await api('finish', { ticket: g.eng.ticket, mode: g.comp, answers: g.answers }) }; setMe(g.rk.r.me); B.got = {}; unkeep(g.eng.ticket); }
  catch (e) {
    if (!e.status || e.status >= 500) keepRound(g); else unkeep(g.eng.ticket);
    g.rk = { st: 'no', again: !e.status || e.status >= 500, why: e.status === 429 ? 'That is enough rounds for the leaderboard today.' : (!e.status || e.status >= 500 ? 'Your score is kept on this device and goes to the leaderboard by itself later. ' : 'This round is not on the leaderboard. ') + whyNot(e) }; }
  drawRank(g); if (K.game() === g) tell();
}
function drawRank(g) { const b = K.$('tzcRank'); if (b && K.game() === g && g.stage === 'end') b.innerHTML = rankHtml(g); }
const btn = (a, label, cls) => `<button class="tzq-btn tzq-sm ${cls || ''}" data-a="${a}">${label}</button>`;
const shownAs = () => `<b>${E(me.showName ? me.name : me.alias)}</b>`;
function rankHtml(g) {
  const k = g.rk, p = K.prefs(); if (!k) return '';
  if (k.st === 'send') return '<p>Checking your score for the leaderboard…</p>';
  if (k.st === 'guest') return p.noBoard ? '' : '<p>Sign in on the Puzzles home to put your next score on the leaderboard.</p>';
  if (k.st === 'off') return '<p>This round was played without a connection to Tehfiz, so it is not on the leaderboard.</p>';
  if (k.st === 'no') return `<p>${k.why || (k.again ? 'The score could not be sent to the leaderboard.' : 'This round could not be put on the leaderboard.')}</p>${k.again ? `<div class="tzc-lbtns">${btn('lsend', 'Try again')}</div>` : ''}`;
  if (me.hidden) return '';
  if (k.r.held) return '<p>That was very quick, so this score is checked by hand before it goes on the leaderboard.</p>';
  if (me.joined) {
    const r = k.r.rank || {}, one = (x, t) => (x ? `<span class="tzq-schip"><b>#${fmt(x.rank)}</b> ${t}</span>` : '');
    return `<div class="tzq-schips">${one(r.week, 'this week')}${one(r.all, 'of all time')}</div>${plate('Your best ' + COMP[g.comp].name + ' scores, listed as')}`;
  }
  if (p.noBoard) return '';
  return `<h3>Put this score on the leaderboard?</h3>${plate(me.showName ? 'Everyone would see' : 'You would be listed as')}
    <div class="tzc-lbtns">${nameBtns()}</div><p>${me.adult ? 'Everyone can see the leaderboard.' : 'Everyone can see the leaderboard, but nobody sees who you are.'}</p>
    <div class="tzc-lbtns">${btn('ljoin', 'Yes, list me', 'tzq-pri')}${btn('lnever', 'No thanks')}</div>${meErrHtml()}`;
}
/* cp2 (Emad): the name made for them is not a line of small print: a plate here and on the Compete home,
   there from the first time they open it, with the ways to change it beside it. */
const plate = (over) => `<div class="tzc-plate"><small>${over}</small><b>${E(me.showName ? me.name : me.alias)}</b></div>`;
const nameBtns = () => (me.showName ? btn('lalias', 'Use a made-up name') : btn('lagain', '↻ New name') + (me.adult && me.name ? btn('lname', 'Use my own name') : ''));
const meErrHtml = () => (meErr ? `<p class="tzc-lerr" role="alert">${E(meErr)}</p>` : '');
function nameHtml() {
  if (!signed()) return `<div class="tzc-plate"><small>Your leaderboard name</small><b class="none">Sign in to get one</b></div><p>We make a name for you, so nobody has to use their own.</p><div class="tzc-lbtns">${btn('hacct', 'Sign in', 'tzq-pri')}</div>`;
  if (!me) return `<div class="tzc-plate"><small>Your leaderboard name</small><b class="none">${meOff ? 'Not loaded' : '…'}</b></div>${meOff ? `<div class="tzc-lbtns">${btn('lload', 'Try again')}</div>` : ''}`;
  if (me.hidden) return '<p>You have been taken off the leaderboard. Questions? Write to contact@tehfiz.com.</p>';
  if (leaving) return `${plate('Leave the leaderboard?')}<p>Your scores there are removed. Your own rounds and badges stay, but only you see them.</p><div class="tzc-lbtns">${btn('lleave', 'Leave')}${btn('lstay', 'Stay', 'tzq-pri')}</div>`;
  return `${plate(me.joined ? 'You are on the leaderboard as' : 'Your leaderboard name')}<p>${me.joined ? '' : 'Only you see it until you are listed.'}</p>
    <div class="tzc-lbtns">${me.joined ? '' : btn('ljoin', 'List me', 'tzq-pri')}${nameBtns()}${me.joined ? btn('lask', 'Leave') : ''}</div>${meErrHtml()}`;
}
function drawName() {
  const b = K.$('tzcName'); if (!b) return;
  const f = b.contains(document.activeElement) && document.activeElement.dataset.a;
  b.innerHTML = nameHtml();
  if (f) { const x = b.querySelector(`[data-a="${f}"]`) || b.querySelector('button'); if (x) x.focus({ preventScroll: true }); }
}
let me = null, meErr = '', meOff = false, meBusy = false, leaving = false;   // me: {alias, joined, adult, name, showName, hidden}, from the server
const B = { mode: 'blitz', span: 'week', got: {}, who: null };
const bKey = () => B.mode + '|' + B.span;
async function loadBoard() {
  const who = (signed() || {}).key || null, k = bKey(); if (who !== B.who) { B.who = who; B.got = {}; me = null; leaving = false; meErr = ''; }
  const x = B.got[k]; if (location.protocol === 'file:' || (x && (x.busy || (Date.now() - x.at < 60000 && x.r)))) return;
  B.got[k] = { busy: true, at: Date.now(), r: x && x.r };
  let got; try { const r = await api('board', null, '?mode=' + B.mode + '&span=' + B.span); got = { at: Date.now(), r }; if (who === B.who) { me = r.me; if (!me && who) me = (await api('me', {})).me; meOff = false; } } catch (e) { got = got && got.r ? got : { at: Date.now(), err: true }; meOff = !me; }   // the first time: a name is made for them
  if (who === B.who) B.got[k] = got;
  drawBoard(); drawName(); drawBadges(); tell();
  if (got.r && kept().length && await sendKept()) { B.got = {}; loadBoard(); }
}
const setMe = (x) => { me = Object.assign({ badges: me && me.badges }, x); };   // a finished round's answer has no badges in it
function drawBoard() { const b = K.$('tzcBoard'); if (b) b.innerHTML = boardHtml(); }
async function doMe(what, g) {   // join, leave, again (another alias), name, alias
  if (meBusy) return; meBusy = true; meErr = '';
  // on a phone the first request after a pause can go down a dead line: asked once more, which does no harm
  const ask = () => api('me', { do: what });
  try { setMe((await ask().catch((e) => { if (e.status) throw e; return ask(); })).me); leaving = false; B.got = {}; if (what === 'join') sfx('seal'); if (g && what === 'join') { const r = await api('board', null, '?mode=' + g.comp + '&span=week').catch(() => null), a = await api('board', null, '?mode=' + g.comp + '&span=all').catch(() => null), of = (j) => j && (j.rows.find((x) => x.you) || j.mine); g.rk.r.rank = { week: of(r), all: of(a) }; } }
  catch (e) { meErr = e.status === 429 ? 'That is enough new names for today.' : whyNot(e); }
  meBusy = false;
  if (g) { drawRank(g); tell(); } else { drawBoard(); drawName(); loadBoard(); }
}
function boardHtml() {
  const x = B.got[bKey()] || {}, r = x.r, seg = (key, v, label) => `<button data-a="lseg" data-k="${key}" data-v="${v}" aria-pressed="${B[key] === v}">${label}</button>`;
  const row = (y, name) => `<tr${y.you ? ' class="you"' : ''}><td>${y.rank <= 3 ? medal(y.rank, 28) : fmt(y.rank)}</td><td>${name}${y.you ? ' <small>you</small>' : ''}${worn(y)}</td><td>${fmt(y.right)}<span> right</span></td><td>${fmt(y.score)}</td></tr>`;
  let list;
  if (!r) list = `<p class="tzq-note">${x.err ? 'The leaderboard could not be loaded. ' + btn('lload', 'Try again') : 'Loading the leaderboard…'}</p>`;
  else if (!r.rows.length) list = `<p class="tzq-note">${B.span === 'week' ? 'Nobody is listed yet this week. A new week starts every Monday.' : 'Nobody is listed yet.'}</p>`;
  else list = `<table><tbody>${r.rows.map((y) => row(y, E(y.name))).join('')}${r.mine ? row(Object.assign({ you: true }, r.mine), shownAs()) : ''}</tbody></table>`;
  const foot = signed() ? '' : '<p>Anyone can look. To be listed, sign in and play a round.</p>';
  return `<div class="tzc-lhead"><h3>Leaderboard</h3><span class="tzc-seg" role="group" aria-label="Mode">${seg('mode', 'blitz', 'Blitz')}${seg('mode', 'arcade', 'Arcade')}</span><span class="tzc-seg" role="group" aria-label="Since when">${seg('span', 'week', 'This week')}${seg('span', 'all', 'All time')}</span></div>
    ${list}<div class="tzc-lfoot">${foot}</div>`;
}
/* ── badges ─────────────────────────────────────────────────────────────── */
const STAR_COL = ['#ffd34d', '#cdd5df', '#e0a06a'], ORD = ['1st', '2nd', '3rd'];
const starPath = (c, r) => { let d = ''; for (let i = 0; i < 16; i++) { const q = i % 2 ? r * 0.7654 : r, a = i * Math.PI / 8; d += (i ? 'L' : 'M') + (c + q * Math.cos(a)).toFixed(2) + ' ' + (c + q * Math.sin(a)).toFixed(2); } return d + 'Z'; };
const medal = (p, size, label) => `<svg class="tzc-medal" width="${size}" height="${size}" viewBox="0 0 40 40" ${label ? `role="img" aria-label="${E(label)}"` : `role="img" aria-label="${ORD[p - 1]}"`}>${label ? `<title>${E(label)}</title>` : ''}<path d="${starPath(20, 19)}" fill="${STAR_COL[p - 1]}" stroke="#17191c" stroke-opacity=".35"/><text x="20" y="21" text-anchor="middle" dominant-baseline="middle" font-size="17" font-weight="700" fill="#17191c">${p}</text></svg>`;
const day = (t, o) => new Date(t).toLocaleDateString('en-GB', Object.assign({ timeZone: 'UTC' }, o));
function weekText(w) {   // 21–27 December 2026
  const a = Date.parse(w), b = a + 6 * 864e5, m = day(a, { month: 'long' }) === day(b, { month: 'long' }), y = day(a, { year: 'numeric' }) === day(b, { year: 'numeric' });
  return day(a, Object.assign({ day: 'numeric' }, m ? {} : { month: 'long' }, y ? {} : { year: 'numeric' })) + (m ? '–' : ' – ') + day(b, { day: 'numeric', month: 'long', year: 'numeric' });
}
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times');
function worn(y) {   // beside a name on the leaderboard: the weeks won, and the place of all time while the week is shown
  const w = (y.won || []).map((n, i) => (n ? `<span class="tzc-wn">${medal(i + 1, 22, `${ORD[i]} in a week, ${times(n)}`)}${n > 1 ? '×' + n : ''}</span>` : '')).join('');
  const t = y.top && B.span === 'week' ? `<span class="tzc-topc">${ORD[y.top - 1]} of all time</span>` : '';
  const i = y.you ? bestOwn(B.mode) : -1, s = i < 0 ? '' : `<button class="tzq-btn tzq-sm tzc-rshare" data-a="bshare" data-i="${i}" aria-label="Share your badge: ${badgeName(own()[i])}">Share</button>`;
  return w || t || s ? `<span class="tzc-worn">${t}${w}${s}</span>` : '';
}
const own = () => { const b = me && !me.hidden && me.badges; return b ? b.all.map((x) => Object.assign({ all: 1 }, x)).concat(b.weeks) : []; };
/* The badge that Share on their row is for: the place of all time, or else the best week, the newest of equals. */
const bestOwn = (mode) => own().reduce((b, x, i, l) => (x.mode === mode && (b < 0 || (!l[b].all && x.place < l[b].place)) ? i : b), -1);
const badgeName = (x) => `${ORD[x.place - 1]} in ${COMP[x.mode].name}`;
function badgesIn(page) {
  const l = own();
  if (!l.length) return `<p class="tzq-note">${signed() ? (me && me.joined ? 'Finish' : 'Join the leaderboard and finish') : 'Sign in, join the leaderboard and finish'} a week in the first three of Blitz or Arcade to win one. The first three of all time have one too.</p>`;
  if (page) return `<div class="tzq-mslist">${l.map((x, i) => `<div class="tzq-mscard tzc-bcard"><div class="tzq-mstop">${medal(x.place, 58)}<div><b>${badgeName(x)}</b><small>${x.all ? 'Of all time. Yours for as long as you hold the place.' : 'Week of ' + weekText(x.week)}</small></div></div><div class="tzq-msfoot"><span class="tzq-sp"></span>${btn('bshare" data-i="' + i, 'Share')}</div></div>`).join('')}</div>`;
  const sum = new Map(); l.forEach((x, i) => { const k = [x.all ? 1 : 0, x.mode, x.place].join(); const o = sum.get(k) || { x, i, n: 0 }; o.n++; sum.set(k, o); });
  return `<div class="tzc-bset">${[...sum.values()].map(({ x, i, n }) => `<button data-a="bshare" data-i="${i}" aria-label="Share: ${badgeName(x)}, ${x.all ? 'all time' : 'of the week'}">${medal(x.place, 46)}<b>${COMP[x.mode].name}${n > 1 ? ' ×' + n : ''}</b><small>${x.all ? 'all time' : 'of the week'}</small><u>Share</u></button>`).join('')}</div>`;
}
const badges = (page) => (page ? `<h3 class="tzq-msh">Leaderboard badges <span class="tzq-note">the first three of each week, and of all time</span></h3><div id="tzcBadges" data-page="1">${badgesIn(true)}</div>`
  : `<div class="tzq-grow tzq-achh"><h3>Leaderboard badges</h3></div><div id="tzcBadges">${badgesIn(false)}</div>`);
/* cp6 (Emad): a badge pops up when it is won, once. One of all time: at the end of the round that won it, or the next
   time they are here (a place can also be won by joining, or when someone above leaves). One of a week: the next time they
   open Puzzles after it closed. Told is kept with their settings: prefs.bdg, the newest week told, and prefs.bdgA,
   {mode: place of all time told}. A better place is news; the same one is not; one lost and won back is. */
function news() {
  const p = K.prefs(); if (!me || me.hidden || !me.badges) return [];
  const told = Object.assign({}, p.bdgA), now = Object.fromEntries(me.badges.all.map((x) => [x.mode, x.place])); let less = false;
  Object.keys(told).forEach((m) => { if (now[m] === told[m] || now[m] < told[m]) return; less = true; if (now[m]) told[m] = now[m]; else delete told[m]; });
  if (less) { p.bdgA = told; K.savePrefs(); }
  return own().filter((x) => (x.all ? !(told[x.mode] <= x.place) : x.week > (p.bdg || ''))).slice(0, 6);
}
let telling = false;
async function tell() {
  if (telling || !K.popRoom() || !news().length) return;
  telling = true;
  // told on another device already? Its word comes first, but is not waited for long
  if (window.TehfizCloud) await Promise.race([TehfizCloud.now().catch(() => 0), new Promise((r) => setTimeout(r, 2500))]);
  telling = false;
  const l = news(), p = K.prefs(); if (!l.length || !K.popRoom()) return;
  css();
  K.badgePop(l.map(badgeCard));
  if (me.badges.weeks[0]) p.bdg = me.badges.weeks[0].week;
  p.bdgA = Object.fromEntries(me.badges.all.map((x) => [x.mode, x.place])); K.savePrefs();
  if (window.TehfizCloud) TehfizCloud.now().catch(() => 0);
}
/* The home is on the screen. Competitive asks for the leaderboard itself; on Casual someone who plays Competitive
   asks once a week, so a badge of last week is told there too. */
const monday = () => { const d = new Date(); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
async function look() {
  const p = K.prefs(), w = monday();
  if (p.tab === 'compete' || !signed() || !p.seen || p.bdgW === w || looking) return;
  looking = true; await loadBoard(); looking = false;
  if (me && me.badges && signed()) { K.prefs().bdgW = w; K.savePrefs(); }
}
let looking = false;
function drawBadges() {
  const b = K.$('tzcBadges'); if (b) b.innerHTML = badgesIn(!!b.dataset.page);
}
function badgeCard(x) {
  const n = COMP[x.mode].name, when = x.all ? 'Of all time, on ' + K.longDate(Date.now()) : 'Week of ' + weekText(x.week);
  return { o: { kick: x.all ? 'All-time leaderboard' : 'Weekly leaderboard', icon: ORD[x.place - 1], star: STAR_COL[x.place - 1], kind: x.mode, comp: true, title: badgeName(x), line: when, foot: 'Whole Quran  ·  all four puzzles mixed' },
    file: `tehfiz-${x.mode}-${ORD[x.place - 1]}-${x.all ? 'all-time' : x.week}`, text: `I came ${ORD[x.place - 1]} in ${n} on the ${x.all ? 'all-time' : 'weekly'} Tehfiz Puzzles leaderboard. https://tehfiz.com/puzzles/` };
}
function shareBadge(i, b) { const x = own()[i], c = x && badgeCard(x); if (c) K.shareCard(c.o, c.file, c.text, b); }
function boardClick(a, b, g) {   // the buttons above, on the home and on the end screen
  if (a === 'lseg') { B[b.dataset.k] = b.dataset.v; drawBoard(); loadBoard(); const f = document.querySelector(`#tzcBoard [data-v="${b.dataset.v}"]`); if (f) f.focus({ preventScroll: true }); }
  else if (a === 'lload') { B.got = {}; meOff = false; drawBoard(); drawName(); loadBoard(); }
  else if (a === 'bshare') shareBadge(+b.dataset.i, b);
  else if (a === 'lsend') { sendRound(g); drawRank(g); }
  else if (a === 'lnever') { K.prefs().noBoard = 1; K.savePrefs(); drawRank(g); }
  else if (a === 'lask' || a === 'lstay') { leaving = a === 'lask'; drawName(); }
  else if (/^l(join|leave|again|name|alias)$/.test(a || '')) { if (a === 'ljoin' && K.prefs().noBoard) { delete K.prefs().noBoard; K.savePrefs(); } doMe(a.slice(1), g); }
  else return false;
  return true;
}

/* ── a challenge ────────────────────────────────────────────────────────── */
const linkOf = (g) => 'https://tehfiz.com/puzzles/#challenge=' + [g.comp, g.eng.seed, g.score, g.right].join('-');
function readLink(h) {
  const m = /^#challenge=(blitz|arcade)-([a-z0-9]{8,16})-(\d{1,8})-(\d{1,4})$/.exec(h || '');
  return m && { mode: m[1], seed: m[2], score: +m[3], right: +m[4] };
}
async function sendChallenge(g, b) {
  const url = linkOf(g), text = `I scored ${fmt(g.score)} in ${COMP[g.comp].name} on Tehfiz Puzzles. You get the same questions. Can you beat it?`, was = b.innerHTML;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  let ok = true; try { await navigator.clipboard.writeText(text + ' ' + url); } catch (e) { ok = false; }
  if (!ok) { const l = K.$('tzcLink'); if (l) { l.hidden = false; l.value = url; l.focus(); l.select(); } return; }
  b.textContent = 'Link copied'; say('Link copied'); setTimeout(() => { if (b.isConnected) b.innerHTML = was; }, 2500);
}

/* ── drawing ────────────────────────────────────────────────────────────── */
const focus = (q) => { const f = document.querySelector('#tzqGame ' + q); if (f) f.focus({ preventScroll: true }); };
function say(t) {   // for screen readers: the page itself is drawn afresh each time
  let l = K.$('tzcLive'); if (!l) { l = document.createElement('div'); l.id = 'tzcLive'; l.className = 'tzc-sr'; l.setAttribute('aria-live', 'polite'); (K.$('tzqGame').parentNode || document.body).appendChild(l); }
  l.textContent = t;
}
const clockText = (ms) => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function paint(g) {   // only the clock, ten times a second
  const t = K.$('tzcT'), b = K.$('tzcB'), w = K.$('tzcClock'); if (!t || !b || !w) return;
  const bl = g.comp === 'blitz', left = bl ? blitzLeft(g) : askLeft(g), all = bl ? BLITZ_MS : (g.cur && g.cur.total) || 1;
  t.textContent = bl ? clockText(left) : g.cur && g.cur.total ? Math.ceil(left / 1000) + ' s' : '';
  const k = bl || (g.cur && g.cur.total) ? left / all : 1, tide = K.$('tzcTide'); if (tide) tide.style.transform = 'translateY(' + ((1 - k) * 100).toFixed(2) + '%)';
  b.style.transform = 'scaleX(' + k.toFixed(4) + ')';
  const low = left > 0 && left <= (bl ? 10000 : 5000); w.classList.toggle('low', low); if (tide) tide.classList.toggle('low', low && open(g));
}
const flame = '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3 0-3-1-5 1-8z" fill="#ff8a3d"/></svg>';
const RULES = {
  blitz: ['2 minutes on the clock, and it runs whatever tab you are on. It stops while you look at an answer.', 'A right answer is 1,000 points, and more in a run.', 'A wrong answer takes 500 away. Not sure? Skip it.', 'Spot the Spot asks for the page one time and the surah and ayah the next. The closer you are, the more points you get, up to 1,000. A guess is never wrong there, and your run carries on.'],
  arcade: ['Each question has its own timer. Faster answers score more.', 'A wrong answer or running out of time is a strike. Three strikes end the round.', 'Every 8 right answers is a level up, and the timers get shorter.', 'Spot the Spot asks for the page one time and the surah and ayah the next. It has its own 5,000 points. A guess takes off a little when it is near and a lot when it is far: 1 page off takes 244, 10 pages about 2,000. When they run out, that is a strike and you start again at 5,000.'],
};
function draw(g, root) {
  const bl = g.comp === 'blitz', c = g.cur;
  root.className = 'tzq-game open tzq-c-' + g.comp;
  const playing = g.stage === 'play';
  const clock = playing ? `<div class="tzc-clock${c && c.done ? ' still' : ''}" id="tzcClock">
      ${bl ? '' : `<span class="tzc-strikes" role="img" aria-label="${g.strikes} of ${STRIKES} strikes">${Array.from({ length: STRIKES }, (_, i) => `<i class="${i < g.strikes ? 'on' : ''}${c && c.done && c.fb.struck && i === g.strikes - 1 ? ' new' : ''}">✕</i>`).join('')}</span><span class="tzc-lv">Level ${level(g)}</span>`}
      <span class="tzc-bar"><i id="tzcB"></i></span><b class="tzc-t" id="tzcT" role="timer"></b></div>${bl ? '' : `<div class="tzc-pool tzq-c-where${c && c.fb && c.fb.miss ? ' hit' : ''}" title="What your Spot the Spot guesses miss comes off here. At 0 it is a strike."><span>Spot points</span><span class="tzc-bar"><i style="transform:scaleX(${g.pool / R.POOL})"></i></span><b>${fmt(g.pool)}</b></div>`}` : '';
  let body;
  if (g.stage === 'rules') body = `<div class="tzc-start"><h2>${g.vs ? 'A challenge in ' : ''}${COMP[g.comp].name}</h2>${g.vs ? `<p class="tzc-vs"><b>${fmt(g.vs.score)}</b> to beat, with ${g.vs.right} right. You get the same questions.</p>` : ''}<p>Whole Quran, with all four puzzles mixed.</p><ul>${RULES[g.comp].map((t) => `<li>${t}</li>`).join('')}</ul>
      <div class="tzq-acts"><button class="tzq-btn" data-a="close">Not now</button><span class="tzq-sp"></span><button class="tzq-btn tzq-pri" data-a="go">Start <kbd>↵</kbd></button></div></div>`;
  else if (g.stage === 'count') body = `<div class="tzc-count" aria-hidden="true"><b>${g.count}</b><span>${bl ? '2 minutes. Go for the longest run.' : 'Three strikes. Beat the timer.'}</span></div>`;
  else if (g.stage === 'end') body = endHtml(g);
  else if (!c) body = '<div class="tzq-wait">Getting the next question… The clock is stopped.</div>';
  else if (c.error) body = `<div class="tzq-wait">The Quran text could not be loaded. The clock is stopped. Check the connection and try again.<div class="tzq-acts tzq-cacts2b"><button class="tzq-btn" data-a="endnow">End the round</button><button class="tzq-btn tzq-pri" data-a="retry">Try again</button></div></div>`;
  else body = `<div class="tzc-q tzq-c-${g.kind}"><div><span class="tzq-gchip">${E(KINDS[g.kind].name)}</span>${g.kind === 'where' ? `<span class="tzc-byw">${g.mode === 'ayah' ? 'by surah &amp; ayah' : 'by page'}</span>` : ''}</div>${K.questionHtml()}</div>`;
  const ask = g.ask ? `<div class="tzq-mpop" role="dialog" aria-modal="true" aria-label="End this round?"><div class="tzc-ask"><b>End this round?</b><p>${playing && open(g) ? 'The clock is still running. ' : ''}A round ended early is kept as unfinished and doesn’t count as a best.</p><div class="tzq-acts"><button class="tzq-btn" data-a="quit">End it</button><span class="tzq-sp"></span><button class="tzq-btn tzq-pri" data-a="keep">Keep playing</button></div></div></div>` : '';
  const up = g.stage === 'count' ? (g.count - 1) / 3 : g.stage === 'end' ? 1 : 0, hit = c && c.done && c.fb && c.fb.struck;   // the colour rises with the count of three
  root.innerHTML = `<div class="tzc-bg" aria-hidden="true"><i id="tzcTide" class="${g.stage === 'count' ? 'up' : ''}" style="transform:translateY(${(up * 100).toFixed(1)}%)"></i><u></u>${hit ? '<s></s>' : ''}</div><div class="tzc-head"><div class="tzq-top tzq-gtop"><div class="tzq-topin"><b class="tzq-gchip">${COMP[g.comp].name}</b><span class="tzq-pill tzq-por">${g.vs ? 'To beat: ' + fmt(g.vs.score) : 'Whole Quran'}</span><span class="tzq-sp"></span>
      ${playing ? `<span class="tzq-pill tzq-run" title="Right in a row">${flame}<span class="tzc-rl">Run </span>${g.streak}</span>` : ''}${g.stage === 'end' || g.stage === 'rules' ? '' : `<span class="tzq-gscore" aria-label="Score">${fmt(g.score)}</span>`}
      ${K.sndBtn('tzq-x')}<button class="tzq-x" data-a="close" aria-label="Close">✕</button></div></div>${clock}</div>
    <div class="tzq-frame"><div class="tzq-body">${body}</div></div>${ask}`;
  if (playing) paint(g);
}
const place = (v) => `${E(K.sname(v.s))} ${v.s}:${v.a}`;
function result(g) {
  const c = g.cur; if (!c.done || !c.fb) return '';
  const f = c.fb, k = g.kind, last = g.comp === 'arcade' && g.strikes >= STRIKES;
  const head = f.ok ? (k === 'where' ? (c.off === 0 ? 'Spot on!' : 'Close!') : 'Right!') : f.late ? 'Time’s up' : f.plain ? 'Far off' : k === 'where' && !f.struck && g.comp === 'arcade' ? 'Too far' : 'Not this time';
  const strike = f.struck ? `<span class="tzq-ptchip tzc-lost">${k === 'where' && !f.late ? 'Spot points used up: strike ' : 'Strike '}${g.strikes}${last ? ', round over' : ''}</span>` : '';
  const pool = f.miss && !f.late ? `<span class="tzq-ptchip tzc-miss1">−${fmt(f.miss)} Spot points</span>` : '';
  const chips = f.ok || f.plain ? `<span class="tzq-ptchip">+${fmt(f.base)}</span>${f.extra ? `<span class="tzq-ptchip tzq-ptrun">${g.comp === 'blitz' ? 'Run' : 'Speed'} +${fmt(f.extra)}</span>` : ''}${f.level ? `<span class="tzq-ptchip tzc-up">Level ${f.level}: shorter timers</span>` : ''}${pool}${strike}`
    : g.comp === 'blitz' ? (f.lost ? `<span class="tzq-ptchip tzc-lost">−${fmt(f.lost)}</span>` : '') : pool + strike;
  const line = k === 'where' ? `${c.vs.length > 1 ? 'The first ayah' : 'It'} is <b>${place(c.v)}</b>, page ${c.v.page}.${g.mode === 'ayah' && !f.late ? ` You said ${E(K.sname(c.gs))} ${c.gs}:${c.ga}: ${c.gs === c.v.s && c.ga === c.v.a ? 'exactly right' : c.gs === c.v.s ? `same surah, ${Math.abs(c.ga - c.v.a)} ayah${Math.abs(c.ga - c.v.a) === 1 ? '' : 's'} off` : c.off < 1 ? 'less than a page away' : `about ${Math.round(c.off)} page${Math.round(c.off) === 1 ? '' : 's'} away`}.` : ''}${c.gp ? ` You said page ${c.gp}: ${c.off ? c.off + ' page' + (c.off === 1 ? '' : 's') + ' away' : 'exactly right'}.` : ''}`
    : k === 'flow' ? `${place(c.cue)} is followed by ${c.nxt.s}:${c.nxt.a}.` : k === 'twins' ? `${place(c.answer)} is the one marked right.` : `That is how ${place(c.v)} ends.`;
  return `<div class="tzq-res ${f.ok ? 'ok' : f.plain ? 'mid' : 'no'}"><b class="tzq-big ${f.ok ? 'good' : f.plain ? '' : 'far'}">${head}</b>${chips}<div>${line}</div></div>`;
}
function acts(g) {
  const c = g.cur, end = g.comp === 'arcade' && g.strikes >= STRIKES;
  if (c.done) return `<div class="tzq-acts"><span class="tzq-note">${c.fb && (!c.fb.ok || c.fb.struck) ? 'The clock is stopped. Take your time.' : ''}</span><span class="tzq-sp"></span><button class="tzq-btn tzq-pri" data-a="next">${end || (g.comp === 'blitz' && g.left <= 0) ? 'See the round' : 'Next'} <kbd>Space</kbd></button></div>`;
  return `<div class="tzq-acts">${g.comp === 'blitz' ? '<button class="tzq-btn" data-a="skip">Skip <kbd>S</kbd></button>' : ''}<span class="tzq-sp"></span>${K.CHOICE.has(g.kind) ? '<span class="tzq-note tzq-keys">Pick with 1–4 or tap</span>' : ''}${g.kind === 'where' && g.mode === 'ayah' ? `<button class="tzq-btn tzq-pri" data-a="check" ${K.whereReady(c) ? '' : 'disabled'}>Check <kbd>Enter</kbd></button>` : ''}</div>`;
}
const levelOf = (x) => R.level(x.right);
function endHtml(g) {
  const RAD = 62, CIRC = 2 * Math.PI * RAD, vs = g.vs, pb = vs ? vs.score : g.prevBest, best = g.score > 0 && (pb == null || g.score > pb), frac = g.score ? Math.min(1, g.score / Math.max(pb || 0, g.score)) : 0;
  const by = MIX.map((k) => { const l = g.items.filter((i) => i.k === k); return `<span class="tzc-by tzq-c-${k}${l.length ? '' : ' none'}"><i></i>${E(KINDS[k].name)} <b>${k === 'where' && g.comp === 'blitz' ? '+' + fmt(l.reduce((t, i) => t + i.pts, 0)) : l.filter((i) => i.ok).length + ' / ' + l.length}</b></span>`; }).join('');
  const miss = g.items.filter((i) => !i.ok);
  const rows = miss.map((i) => { const [s, a] = i.ref.split(':'); return `<tr><td class="tzq-c-${i.k}"><i class="tzc-dot"></i></td><td>${i.k === 'flow' ? 'After ' : ''}${E(K.sname(+s))} ${s}:${a}${i.page ? ' · p. ' + i.page : ''}</td><td>${i.guess == null ? 'Out of time' : i.k === 'ends' ? 'You picked the ending of ' + E(i.guess) : 'You picked ' + E(i.guess)}</td></tr>`; }).join('');
  return `${K.celeHtml()}<div class="tzq-sumcard"><div class="tzq-step">${vs ? 'Challenge · ' : ''}${COMP[g.comp].name} · ${g.comp === 'blitz' ? 'time’s up' : 'three strikes'}</div>
    <div class="tzq-ring"><svg viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="${RAD}" class="bg"/><circle cx="75" cy="75" r="${RAD}" class="fg" style="stroke-dasharray:${CIRC.toFixed(1)};--off:${(CIRC * (1 - frac)).toFixed(1)};--full:${CIRC.toFixed(1)}"/></svg><div><b>${fmt(g.score)}</b><small>points</small></div></div>
    <div class="tzq-schips"><span class="tzq-schip">${g.right} of ${g.n - (g.spots || 0)} right</span><span class="tzq-schip tzq-schip2">Best run ${g.best}</span>${g.comp === 'arcade' ? `<span class="tzq-schip">Level ${level(g)}</span>` : ''}${best && pb != null ? `<span class="tzq-schip tzq-schip3">${vs ? 'Challenge won' : 'New best'}</span>` : ''}</div>
    <div class="tzq-note">${vs ? (g.score > vs.score ? `You beat ${fmt(vs.score)} by ${fmt(g.score - vs.score)}. Send it back!` : g.score === vs.score ? 'Level! Exactly ' + fmt(vs.score) + ' each.' : `${fmt(vs.score - g.score)} short of ${fmt(vs.score)}.`) : !g.n ? 'No questions answered this time.' : pb == null ? 'Your first ' + COMP[g.comp].name + ' round. This is the score to beat.' : best ? 'You beat your best by ' + fmt(g.score - pb) + '.' : 'Your best is ' + fmt(pb) + (g.score === pb ? ', matched.' : ', ' + fmt(pb - g.score) + ' more.')}</div>
    <div class="tzc-rank" id="tzcRank" aria-live="polite">${rankHtml(g)}</div>
    <div class="tzc-bys">${by}</div>
    ${rows ? `<div class="tzc-miss"><h3>To look at again</h3><table class="tzq-tbl">${rows}</table></div>` : ''}
    <div class="tzq-acts"><button class="tzq-btn" data-a="menu">Puzzles home</button>${g.score ? `<button class="tzq-btn" data-a="cshare">Share</button><button class="tzq-btn" data-a="dare">${vs ? 'Challenge back' : 'Challenge a friend'}</button>` : ''}<span class="tzq-sp"></span><button class="tzq-btn tzq-pri" data-a="again">${vs ? 'New round' : 'Play again'} <kbd>↵</kbd></button></div><input class="tzc-link" id="tzcLink" readonly hidden aria-label="Challenge link"></div>`;
}
const doneIn = (x) => (x.kind === 'blitz' ? `${x.right} right in 2 minutes` : `${x.right} right  ·  level ${levelOf(x)}`);
function share(x, btn) {   // x: {kind, score, right, at}
  const n = COMP[x.kind].name;
  K.shareCard({ kick: n, icon: String(x.right), kind: x.kind, comp: true, title: fmt(x.score) + ' points', line: doneIn(x) + '  ·  whole Quran', foot: 'Can you beat it?  ·  ' + K.longDate(x.at) },
    'tehfiz-' + x.kind + '-' + x.score, `I scored ${fmt(x.score)} in ${n} on Tehfiz Puzzles: ${doneIn(x).replace(/\s+·\s+/g, ', ')}. Can you beat it? https://tehfiz.com/puzzles/`, btn);
}

/* ── taps and keys ──────────────────────────────────────────────────────── */
function leave(g) {   // ✕ or Esc: asked only once there is something to lose
  if (g.stage !== 'play' || !g.items.length) { K.close(); return; }
  clearTimeout(g.auto); g.auto = null; g.ask = true; K.draw(); focus('[data-a="keep"]');
}
function keep(g) { g.ask = false; if (g.cur && g.cur.done && g.cur.fb && g.cur.fb.ok) next(g); else K.draw(); }
function click(g, a, b) {
  if (a === 'mshare' || a === 'mclose') return false;   // the milestone pop-up is the puzzles' own
  if (a === 'keep') { keep(g); return true; }
  if (a === 'quit' || a === 'menu') { K.close(); return true; }
  if (g.ask) return true;
  if (g.stage === 'end' && boardClick(a, b, g)) return true;
  if (a === 'close') leave(g);
  else if (a === 'go') countdown(g);
  else if (a === 'next' || a === 'retry') next(g);
  else if (a === 'endnow') { if (g.items.length) finish(g); else K.close(); }
  else if (a === 'skip') skip(g);
  else if (a === 'again') play(g.comp);
  else if (a === 'dare') sendChallenge(g, b);
  else if (a === 'cshare') share({ kind: g.comp, score: g.score, right: g.right, at: g.at }, b);
  else if (b.dataset.o != null) pick(g, +b.dataset.o);
  else if (open(g) && b.dataset.gj) { g.cur.gj = +b.dataset.gj; sfx('tap'); K.draw(); focus(g.mode === 'ayah' ? '[data-gs]' : '[data-gp]'); }
  else if (open(g) && b.dataset.gs) { g.cur.gs = +b.dataset.gs; g.cur.ga = null; sfx('tap'); K.draw(); focus('#tzqAyah'); }
  else if (open(g) && a === 'resurah') { g.cur.gs = g.cur.ga = null; K.draw(); focus('[data-gs]'); }
  else if (a === 'check') pickAyah(g);
  else if (open(g) && a === 'rejuz') { g.cur.gj = null; K.draw(); focus('[data-gj]'); }
  else if (b.dataset.gp) pickPage(g, +b.dataset.gp);
  return true;
}
function key(g, e) {
  const on = e.target && e.target.closest && e.target.closest('button'), go = e.key === 'Enter' || e.key === ' ';
  if (e.key === 'Escape') { if (g.ask) keep(g); else leave(g); return true; }
  if (g.ask) return false;
  if (go && on && !on.matches('[data-a="go"],[data-a="again"],[data-a="next"]')) return !!(g.cur && g.cur.done) && !on.dataset.a ? (next(g), true) : false;
  if (g.stage === 'rules') { if (go) { countdown(g); return true; } return false; }
  if (g.stage === 'end') { if (go) { play(g.comp); return true; } return false; }
  const c = g.cur; if (g.stage !== 'play' || !c || g.busy) return e.key === ' ';
  if (c.error) { if (go) { next(g); return true; } return false; }
  if (c.done) { if (go || e.key === 'ArrowRight') { next(g); return true; } return false; }
  if (e.key === 'Enter' && g.kind === 'where' && g.mode === 'ayah' && K.whereReady(c)) { pickAyah(g); return true; }
  if (K.CHOICE.has(g.kind) && /^[1-4]$/.test(e.key) && c.opts[+e.key - 1]) { pick(g, +e.key - 1); return true; }
  if ((e.key === 's' || e.key === 'S') && g.comp === 'blitz') { skip(g); return true; }
  return false;
}

/* ── the home, behind Compete ───────────────────────────────────────────── */
const PIC = {
  blitz: '<svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="46" r="27" fill="#fff"/><path d="M36 10h12M42 10v9" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M42 46V28a18 18 0 0 1 17.500 14z" fill="#e0a526"/><circle cx="42" cy="46" r="4" fill="#17191c"/></svg>',
  arcade: '<svg width="132" height="60" viewBox="0 0 132 60" aria-hidden="true"><g fill="none" stroke-linecap="round"><g fill="#fff" stroke="none"><rect x="4" y="12" width="36" height="36" rx="10"/><rect x="48" y="12" width="36" height="36" rx="10"/><rect x="92" y="12" width="36" height="36" rx="10" opacity=".45"/></g><path d="M15 23l14 14m0-14L15 37M59 23l14 14m0-14L59 37" stroke="#4a43a8" stroke-width="5"/></g></svg>',
};
const DESC = { blitz: 'Two minutes. Score as many points as you can.', arcade: 'A timer on every question. Keep going until three strikes.' };
function home(L) {
  css(); setTimeout(loadBoard, 0);
  const cards = Object.keys(COMP).map((k, i) => {
    const rs = L.filter((x) => x.kind === k && x.full && !K.isCh(x)), last = rs[rs.length - 1], top = rs.reduce((b, x) => (!b || x.score > b.score ? x : b), null);
    return `<div class="tzc-card tzq-c-${k}" data-cplay="${k}"><div class="tzq-band" aria-hidden="true">${PIC[k]}</div><div class="tzc-in"><div class="tzq-grow"><b>${COMP[k].name}</b><span class="tzq-sp"></span><kbd class="tzq-k">${i + 1}</kbd></div>
      <p>${DESC[k]}</p><button class="tzq-btn tzq-gplay" data-cplay="${k}">Play</button>
      <div class="tzc-best"><div class="tzq-gbest${top ? '' : ' none'}">${top ? fmt(top.score) : '–'} <small>best</small></div><span class="tzq-sp"></span>${top && top.score ? `<button class="tzq-btn tzq-sm" data-a="cbest" data-k="${k}">Share best</button>` : ''}</div>
      ${rs.length > 1 ? K.spark(rs, Math.max(1, top.score)) : ''}
      <div class="tzq-gmeta tzc-meta"><span>${last ? 'Last ' + fmt(last.score) : 'No rounds yet'}</span><span>${rs.length ? rs.length + ' round' + (rs.length === 1 ? '' : 's') : ''}</span></div>
      <details><summary>How it works</summary><ul>${RULES[k].map((t) => `<li>${t}</li>`).join('')}</ul></details></div></div>`;
  }).join('');
  return `${sky}<div class="tzc-lead"><b>Whole Quran.</b> Every four questions have one of each puzzle, so everyone gets the same mix. Know only a part? Casual asks just what you’ve memorised.</div>${location.protocol === 'file:' ? '' : `<section class="tzc-name" id="tzcName" aria-label="Your leaderboard name">${nameHtml()}</section>`}<div class="tzc-cards">${cards}</div>${location.protocol === 'file:' ? '' : `<section class="tzc-board" id="tzcBoard" aria-label="Leaderboard">${boardHtml()}</section>`}`;
}
function homeClick(b, t) {
  if (b && b.dataset.cplay) { play(b.dataset.cplay); return true; }
  if (b && b.dataset.a === 'cbest') { const x = TehfizPuzzles.rounds(b.dataset.k).reduce((m, r) => (!m || r.score > m.score ? r : m), null); if (x) share({ kind: x.kind, score: x.score, right: x.right || 0, at: K.tOf(x) }, b); return true; }
  if (b && boardClick(b.dataset.a, b)) return true;
  if (t.closest('summary')) return true;
  const c = !b && t.closest('.tzc-card'); if (c && !t.closest('details')) { play(c.dataset.cplay); return true; }
  return false;
}

const sky = '<div class="tzc-bg" aria-hidden="true"><u></u></div>';
/* Casual to Compete: the night opens out from the tab, once. */
function turn() { const h = K.$('tzqHome'); if (!h || K.lessMotion()) return; const b = h.querySelector('[data-t="compete"]').getBoundingClientRect(), z = h.getBoundingClientRect(); h.style.setProperty('--tx', (b.left - z.left + b.width / 2) + 'px'); h.style.setProperty('--ty', (b.top - z.top + b.height / 2) + 'px'); h.classList.add('tzc-turn'); setTimeout(() => h.classList.remove('tzc-turn'), 750); }
const STARS = (() => { let d = ''; for (let i = 0; i < 16; i++) { const r = i % 2 ? 36.74 : 48, a = i * Math.PI / 8; d += (i ? 'L' : 'M') + (48 + r * Math.cos(a)).toFixed(2) + ' ' + (48 + r * Math.sin(a)).toFixed(2); } return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><path d="' + d + 'Z" fill="none" stroke="#fff" stroke-width="1.5"/></svg>') + '")'; })();   // the star of the rubʿ marks; side by side they leave crosses between them
let cssOn = false;
function css() {
  if (cssOn) return; cssOn = true;
  const s = document.createElement('style'); s.id = 'tzcCss'; s.textContent = `
.tzc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}
.tzc-lead{font-size:14px;line-height:1.5;color:var(--ink2,#3f444b);max-width:720px;}
.tzc-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;}
.tzc-card{background:var(--tzq-card);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:16px;overflow:hidden;cursor:pointer;}
.tzc-card:hover,.tzc-card:focus-within{border-color:var(--pzb);box-shadow:0 0 0 1px var(--pzb);}
.tzc-in{display:grid;gap:10px;padding:12px 16px 14px;}
.tzc-in b{font-size:19px;}.tzc-in p{margin:0;font-size:14px;line-height:1.45;color:var(--ink2,#3f444b);}
.tzc-best{display:flex;align-items:center;gap:10px;min-height:34px;}
.tzc-card .tzc-meta{display:flex;}.tzc-card .tzq-spark{display:flex;}
.tzc-card details{font-size:13.5px;color:var(--ink2,#3f444b);border-top:1px solid var(--border,rgba(0,0,0,.12));cursor:auto;}
.tzc-card summary{cursor:pointer;padding:10px 0 4px;font-weight:600;}
.tzc-card ul{margin:4px 0 0;padding-left:18px;display:grid;gap:4px;line-height:1.45;}
@media(max-width:620px){.tzc-cards{grid-template-columns:minmax(0,1fr);}.tzc-card .tzq-band{height:72px;}.tzc-best:has(.none){display:none;}.tzc-card .tzq-band svg{transform:scale(.72);}}
/* the leaderboard */
.tzc-name{background:var(--tzq-card);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:16px;padding:14px 16px;display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;}
.tzc-name p{margin:0;font-size:14px;color:var(--ink2,#3f444b);flex:1 1 180px;}.tzc-name p.tzc-lerr{flex-basis:100%;}
.tzc-plate{display:grid;gap:2px;min-width:0;}.tzc-plate small{font-size:13px;color:var(--ink3,#626973);}
.tzc-plate b{font-size:24px;line-height:1.2;overflow-wrap:anywhere;}.tzc-plate b.none{font-size:19px;color:var(--ink3,#626973);}
.tzc-rank .tzc-plate{justify-items:center;background:var(--parchment3,#dcdcd7);border-radius:14px;padding:12px 24px;}.tzc-rank .tzc-plate b{font-size:28px;}
.tzc-board{background:var(--tzq-card);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:16px;padding:14px 16px;display:grid;gap:12px;}
.tzc-lhead{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;}.tzc-lhead h3{margin:0;font-size:17px;flex:1 1 auto;}
.tzc-seg{display:inline-flex;border:1px solid var(--border2,#cfc9b8);border-radius:9px;overflow:hidden;}
.tzc-seg button{border:0;background:transparent;color:inherit;font:600 13px var(--ui-font,system-ui,sans-serif);min-height:36px;padding:0 12px;cursor:pointer;}
.tzc-seg button[aria-pressed="true"]{background:var(--ink,#17191c);color:var(--parchment,#fff);}
.tzc-board table{width:100%;border-collapse:collapse;font-size:14.5px;}
.tzc-board td{padding:9px 6px;border-top:1px solid var(--border,rgba(0,0,0,.12));font-variant-numeric:tabular-nums;}
.tzc-board tr:first-child td{border-top:0;}
.tzc-board td:first-child{width:2.6em;color:var(--ink3,#626973);}.tzc-board td:nth-child(2){font-weight:600;overflow-wrap:anywhere;}
.tzc-board td:nth-child(3){text-align:right;color:var(--ink3,#626973);font-size:13px;white-space:nowrap;}.tzc-board td:last-child{text-align:right;font-weight:700;white-space:nowrap;}
.tzc-board tr.you td{background:var(--parchment3,#dcdcd7);color:var(--ink,#17191c);}.tzc-board td small{font-weight:500;opacity:.75;}
.tzc-lfoot{display:grid;gap:8px;border-top:1px solid var(--border,rgba(0,0,0,.12));padding-top:12px;}.tzc-lfoot:empty{display:none;}
.tzc-lfoot p,.tzc-rank p{margin:0;font-size:14px;line-height:1.45;color:var(--ink2,#3f444b);}
.tzc-lbtns{display:flex;flex-wrap:wrap;gap:8px;}.tzc-lerr{color:var(--tzq-noc) !important;}
.tzc-rank{display:grid;gap:8px;justify-items:center;text-align:center;max-width:480px;}.tzc-rank:empty{display:none;}.tzc-rank h3{margin:4px 0 0;font-size:16px;}.tzc-rank .tzc-lbtns{justify-content:center;}
.tzc-vs{font-size:15px;}.tzc-vs b{font-size:22px;color:var(--ink,#17191c);}
.tzc-link{width:100%;box-sizing:border-box;height:38px;border-radius:8px;border:1px solid var(--border2,#cfc9b8);background:transparent;color:inherit;padding:0 10px;font:13px ui-monospace,monospace;}
@media(max-width:520px){.tzc-board{padding:12px;}.tzc-board td:nth-child(3) span{display:none;}.tzc-seg{flex:1 1 auto;}.tzc-seg button{flex:1;}.tzc-lhead h3{flex-basis:100%;}}
/* cp5: badges */
.tzc-medal{flex:none;vertical-align:middle;}.tzc-medal text{font-family:var(--ui-font,system-ui,sans-serif);}
.tzc-worn{display:inline-flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-left:10px;font-size:12.5px;font-weight:600;color:var(--ink2,#3f444b);vertical-align:middle;}
.tzc-wn{display:inline-flex;align-items:center;gap:3px;}.tzc-topc{background:#ffd34d;color:#17191c;border-radius:999px;padding:2px 9px;}
.tzc-board tr.you .tzc-worn{color:var(--ink,#17191c);}
.tzc-bset{display:flex;flex-wrap:wrap;gap:14px 18px;}.tzc-bset button{display:grid;justify-items:center;gap:3px;text-align:center;border:0;background:none;color:inherit;font:inherit;padding:4px 6px;border-radius:10px;cursor:pointer;}.tzc-bset u{font-size:12.5px;font-weight:600;text-underline-offset:3px;}@media(hover:hover){.tzc-bset button:hover{background:rgba(127,127,127,.18);}}.tzc-bset b{font-size:13px;}.tzc-bset small{font-size:12px;color:var(--ink2,#3f444b);}
.tzc-bcard .tzq-mstop{align-items:center;}.tzq-comp .tzq-mscard.tzc-bcard{--mk:#ffd34d;}
#tzcBadges>p{margin:0;}.tzq-hframe>#tzcBadges>p{color:#dcdaf3;}
@media(max-width:520px){.tzc-worn{display:flex;margin:3px 0 0;}}
/* the round */
.tzc-head{position:sticky;top:0;z-index:3;}
.tzc-head .tzq-top{position:static;}
.tzc-clock{display:flex;align-items:center;gap:12px;box-sizing:border-box;max-width:1000px;margin:0 auto;padding:10px 20px;background:var(--parchment,#f5f5f3);}
.tzc-bar{flex:1;height:12px;border-radius:6px;background:var(--parchment3,#dcdcd7);overflow:hidden;}
.tzc-bar i{display:block;height:100%;background:var(--pzb);border-radius:6px;transform-origin:left;}
.tzc-t{font:700 22px ui-monospace,'IBM Plex Mono',monospace;min-width:3.2em;text-align:right;font-variant-numeric:tabular-nums;}
.tzc-clock.low .tzc-bar i{background:var(--tzq-noc);}.tzc-clock.low .tzc-t{color:var(--tzq-noc);}
.tzc-clock.still{opacity:.5;}
.tzc-pool{display:flex;align-items:center;gap:10px;box-sizing:border-box;max-width:1000px;margin:0 auto;padding:0 20px 8px;background:var(--parchment,#f5f5f3);font-size:13px;color:var(--ink3,#626973);}
.tzc-pool .tzc-bar{height:6px;}.tzc-pool .tzc-bar i{transition:transform .4s;}.tzc-pool b{font:600 14px ui-monospace,'IBM Plex Mono',monospace;color:var(--ink,#17191c);min-width:3.6em;text-align:right;}
.tzc-pool.hit b{color:var(--tzq-noc);}.tzc-miss1{background:var(--parchment3,#dcdcd7);color:var(--ink,#17191c);}
.tzc-strikes{display:flex;gap:5px;opacity:1;}
.tzc-strikes i{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;font:700 14px var(--ui-font,system-ui,sans-serif);font-style:normal;background:var(--parchment3,#dcdcd7);color:transparent;}
.tzc-strikes i.on{background:var(--tzq-noc);color:#fff;}
.tzc-strikes i.new{animation:tzcHit .45s cubic-bezier(.2,1.5,.4,1);}
@keyframes tzcHit{0%{transform:scale(2.2) rotate(-20deg);opacity:0;}100%{transform:none;opacity:1;}}
.tzc-lv{font-weight:600;font-size:13.5px;white-space:nowrap;}
.tzc-q{display:grid;gap:16px;min-width:0;}
.tzc-up{background:var(--pzb-arcade);color:var(--pzt);}.tzc-lost{background:var(--tzq-noc);}
.tzc-count{display:grid;justify-items:center;gap:10px;padding:14vh 0;color:var(--ink2,#3f444b);font-size:15px;}
.tzc-count b{font:700 110px/1 var(--ui-font,system-ui,sans-serif);color:var(--pzb);animation:tzcIn .5s cubic-bezier(.2,1.5,.4,1);}
@keyframes tzcIn{0%{transform:scale(.4);opacity:0;}100%{transform:none;opacity:1;}}
.tzc-start,.tzc-ask{background:var(--surface,#fff);color:var(--ink,#17191c);border:1px solid var(--border,rgba(0,0,0,.12));border-radius:18px;padding:22px 24px;max-width:520px;width:100%;box-sizing:border-box;margin:6vh auto 0;}
.tzc-start h2{margin:0;font-size:24px;}.tzc-start p{margin:4px 0 0;color:var(--ink2,#3f444b);}
.tzc-start ul{margin:14px 0 20px;padding-left:20px;display:grid;gap:8px;line-height:1.45;font-size:15px;}
.tzc-ask{margin:0;max-width:400px;}.tzc-ask b{font-size:18px;}.tzc-ask p{margin:6px 0 16px;font-size:14px;line-height:1.45;color:var(--ink2,#3f444b);}
.tzc-bys{display:flex;flex-wrap:wrap;gap:8px 18px;justify-content:center;font-size:14px;}
.tzc-by{display:inline-flex;align-items:center;gap:7px;}.tzc-by.none{opacity:.5;}
.tzc-by i,.tzc-dot{width:11px;height:11px;border-radius:3px;background:var(--pzb);display:inline-block;flex:none;}
.tzc-miss{width:100%;}.tzc-miss h3{margin:6px 0 2px;font-size:15px;}
.tzc-miss .tzq-tbl td:last-child{font-family:inherit;color:var(--ink2,#3f444b);}
@media(max-width:520px){.tzc-clock{padding:8px 10px;gap:9px;}.tzc-pool{padding:0 10px 6px;}.tzc-t{font-size:18px;}.tzc-strikes i{width:24px;height:24px;}.tzc-rl{display:none;}.tzc-q{gap:12px;}.tzc-start{margin-top:2vh;padding:18px 16px;}}
/* cp3: the look. --cn the ground, --cf the colour that drains */
.tzq-home.tzq-comp{--cn:#16123f;}.tzq-game.tzq-c-blitz{--cn:#3b1207;--cf:#b93f16;}.tzq-game.tzq-c-arcade{--cn:#17133f;--cf:#4a43a8;}
:root[data-tz-mode="dark"] .tzq-home.tzq-comp{--cn:#0d0b26;}:root[data-tz-mode="dark"] .tzq-game.tzq-c-blitz{--cn:#1f0903;--cf:#7d2b10;}:root[data-tz-mode="dark"] .tzq-game.tzq-c-arcade{--cn:#0d0b26;--cf:#332e78;}
.tzq-game.tzq-c-blitz,.tzq-game.tzq-c-arcade,.tzq-home.tzq-comp{background:var(--cn);}
.tzc-bg{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none;}
.tzq-home .tzc-bg{background:var(--cn);}
.tzc-bg i,.tzc-bg u,.tzc-bg s{position:absolute;inset:0;}
.tzc-bg i{background:var(--cf);will-change:transform;}
.tzc-bg i.up{transition:transform .6s;}
.tzc-bg u{background:${STARS} center/96px;opacity:.13;}
.tzc-bg s{background:#e0301e;opacity:0;animation:tzcStruck .7s ease-out;}
@keyframes tzcStruck{0%{opacity:.85;}100%{opacity:0;}}
.tzc-bg i.low{animation:tzcLow 1s ease-in-out infinite;}
@keyframes tzcLow{50%{opacity:.55;}}
.tzq-home.tzq-comp{isolation:isolate;}
.tzq-home.tzc-turn{background:var(--parchment,#f5f5f3);}
.tzc-turn .tzc-bg{animation:tzcTurn .7s cubic-bezier(.5,0,.2,1) both;}
@keyframes tzcTurn{0%{clip-path:circle(0 at var(--tx,50%) var(--ty,90px));}100%{clip-path:circle(150% at var(--tx,50%) var(--ty,90px));}}
.tzq-comp .tzc-lead{color:#dcdaf3;}.tzq-comp .tzc-lead b{color:#fff;}
.tzq-comp .tzq-modew{color:#fff;}
.tzq-comp .tzq-msh{color:#fff;}.tzq-comp .tzq-msh .tzq-note{color:#c9c6ea;}
.tzq-comp .tzq-msbox,.tzq-comp .tzq-nextms,.tzq-comp .tzq-mscard{--tzq-card:#251f63;--ink:#fff;--ink2:#dcdaf3;--ink3:#bdb9e6;--parchment:#342d80;--border:rgba(255,255,255,.2);--border2:rgba(255,255,255,.35);--tzq-hole:rgba(255,255,255,.1);--parchment3:rgba(255,255,255,.2);color:#fff;}
.tzq-mk-blitz{--mk:#ff9a6b;--mkt:#17191c;}.tzq-mk-arcade{--mk:#b3aef4;--mkt:#17133f;}.tzq-mk-comp{--mk:#ffd34d;--mkt:#17191c;}
.tzq-comp .tzq-msbox .tzq-mbar i,.tzq-comp .tzq-nextms .tzq-mbar i,.tzq-comp .tzq-mscard .tzq-mbar i{background:#ffd34d;}
.tzq-comp .tzq-modes{background:rgba(255,255,255,.14);}.tzq-comp .tzq-modes button[aria-pressed="false"]{color:#e4e2f6;}
.tzq-comp .tzq-modes button:focus-visible{outline-color:#fff;}
.tzc-head{background:var(--cn);}.tzc-head .tzc-clock,.tzc-head .tzc-pool{background:none;color:#fff;}
.tzc-head .tzc-bar{background:rgba(255,255,255,.2);}.tzc-head .tzc-clock .tzc-bar i{background:#fff;}.tzc-head .tzc-pool b{color:#fff;}
.tzc-head .tzc-pool .tzc-bar i{background:#8fc0f2;}
.tzc-head .tzc-clock.low .tzc-bar i{background:#ffd34d;}.tzc-head .tzc-clock.low .tzc-t,.tzc-head .tzc-pool.hit b{color:#ffd34d;}
.tzc-head .tzc-strikes i:not(.on){background:rgba(255,255,255,.18);}
.tzc-byw{color:#fff;font-size:14px;margin-left:10px;}
.tzc-q>.tzq-note,.tzc-q>.tzq-note b,.tzc-q>.tzq-step,.tzc-q>.tzq-acts .tzq-note{color:#fff;}
.tzc-count,.tzc-count b{color:#fff;}
.tzc-q>.tzq-acts .tzq-btn[disabled]{opacity:1;background:rgba(255,255,255,.22);border-color:transparent;color:#fff;}
.tzq-comp .tzq-hframe>p,.tzq-comp .tzq-hframe>.tzq-note{color:#c9c6ea;}
.tzq-comp .tzq-modes button[aria-pressed="true"]{background:#fff;color:#17191c;}
@media(prefers-reduced-motion:reduce){.tzc-strikes i.new,.tzc-count b,.tzc-bg i.low,.tzc-bg s{animation:none;}.tzc-bg i.up{transition:none;}}
`;
  document.head.appendChild(s);
}

/* A challenge link was opened: the page's address goes in, true comes back when it was one. */
TehfizPuzzles.challenge = (hash) => { const c = readLink(hash); if (!c) return false; play(c.mode, c); return true; };
TehfizPuzzles._compete = {   // for tests
  version: VERSION,
  st: () => { const g = K.game(); return g && g.comp ? { comp: g.comp, stage: g.stage, kind: g.kind, mode: g.mode, v: g.cur && g.cur.v && g.cur.v.s ? g.cur.v.s + ':' + g.cur.v.a : null, busy: g.busy, open: open(g), n: g.n, right: g.right, score: g.score, strikes: g.strikes, pool: g.pool, streak: g.streak, best: g.best, level: level(g), left: g.comp === 'blitz' ? blitzLeft(g) : askLeft(g), total: g.cur && g.cur.total, done: !!(g.cur && g.cur.done), error: !!(g.cur && g.cur.error), fb: g.cur && g.cur.fb, page: g.cur && g.cur.v && g.cur.v.page, answer: g.cur && g.cur.opts ? g.cur.opts.indexOf(g.cur.answer) : null, items: g.items, answers: g.answers, seed: g.eng.seed, ticket: !!g.eng.ticket, rk: g.rk } : null; },
  setLeft: (ms) => { const g = K.game(); if (g.comp === 'blitz') g.left = ms + (open(g) ? since(g.cur.t0) : 0); else g.cur.total = Math.round(ms + since(g.cur.t0)); },
  link: () => linkOf(K.game()),
};
return { next, pick, result, acts, draw, click, key, entry, stop, home, homeClick, play, warm, turn, sky, badges, look };
});
})();
