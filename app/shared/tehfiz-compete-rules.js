/* tehfiz-compete-rules.js — cr3 (25 Dec 2026): the rules of Blitz and Arcade, with nothing of the page in them.
   The page plays by them and the server works the score of a leaderboard round out again by them
   (src/competeRules.js is a copy, made by make-compete-rules.py). Which questions a round asks follows
   from its seed alone, so a challenge link asks the same ones and the server knows what was asked. */
window.TehfizCompeteRules = (function () {
'use strict';
const MIX = ['where', 'flow', 'twins', 'ends'];
const R = {
  VERSION: 'cr3', MIX, BLITZ_MS: 120000, RIGHT: 1000, RUN_STEP: 100, RUN_MAX: 500, WRONG: 500,
  STRIKES: 3, SPEED: 500, LEVEL_UP: 8, SHRINK: 0.9, SHRINK_MIN: 0.4,
  POOL: 5000,         // Arcade: the Spot points (cr2)
  BASE: { where: 30, flow: 10, twins: 12, ends: 10 }, AYAH: 10, PER_WORD: 0.25,   // seconds
  MIN_MS: 250,        // a tap sooner than this was meant for the question before
  SEED: /^[a-z0-9]{8,16}$/,
};
/* A stream of numbers from 0 to 1 that is always the same for the same words. */
R.rng = (words) => {
  let h = 1779033703 ^ words.length;
  for (let i = 0; i < words.length; i++) { h = Math.imul(h ^ words.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); let a = (h ^ (h >>> 16)) >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};
R.shuffle = (l, rnd) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* compete.json, read: the ayahs each puzzle may ask about, their words, pages and surahs. */
R.read = (d) => {
  const sum = (t) => { let n = 0; return t.split(',').map((x) => (n += +x)); };
  const D = { where: sum(d.where), flow: sum(d.flow), twins: sum(d.twins), ends: sum(d.ends), pages: sum(d.pages) };
  D.fam = new Map(); d.fam.split(',').forEach((f, i) => D.fam.set(D.ends[i], +f));
  D.words = (v) => d.words.charCodeAt(v - 1) - 48;
  const starts = sum('1,' + d.surahs);
  D.surah = (v) => { let lo = 0, hi = 113; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= v) lo = m; else hi = m - 1; } return lo + 1; };
  D.page = (v) => { let lo = 0, hi = 603; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (D.pages[m] <= v) lo = m; else hi = m - 1; } return lo + 1; };
  return D;
};
/* The questions of a seed. at(i) → {k: puzzle, v: ayah}: every four are one of each puzzle, and no ayah comes
   twice in a puzzle. spare(i, n): what is asked instead when the page cannot make question i from its ayah. */
R.sequence = (seed, D) => {
  const got = [], used = { where: new Set(), flow: new Set(), twins: new Set(), ends: new Set() }; let four = [];
  const add = () => {
    const i = got.length; if (i % 4 === 0) four = R.shuffle(MIX, R.rng(seed + '|mix|' + i));
    const k = four[i % 4], l = D[k], rnd = R.rng(seed + '|' + i); let v = 0, t = 0;
    do { v = l[Math.floor(rnd() * l.length)]; } while (used[k].has(v) && ++t < 50);
    used[k].add(v); got.push({ k, v });
  };
  return {
    at: (i) => { while (got.length <= i) add(); return got[i]; },
    spare(i, n) { const k = this.at(i).k, l = D[k]; return { k, v: l[Math.floor(R.rng(seed + '|' + i + '|' + n)() * l.length)] }; },
  };
};
/* cr3 (Emad): Spot the Spot takes turns, by page and by surah and ayah. It comes once in every four questions. */
R.spotBy = (i) => (Math.floor(i / 4) % 2 ? 'ayah' : 'page');
/* Where an ayah is, in pages: its page and how far down it, by the words before it. */
R.pos = (v, D) => {
  const p = D.page(v), end = p < 604 ? D.pages[p] : 6237; let before = 0, all = 0;
  for (let x = D.pages[p - 1]; x < end; x++) { const n = D.words(x); all += n; if (x < v) before += n; }
  return p + before / all;
};
/* How many pages away a guess is: pick is a page, or an ayah (1 to 6236). */
R.off = (by, pick, v, D) => Math.abs(by === 'page' ? pick - D.page(v) : R.pos(pick, D) - R.pos(v, D));
/* Arcade: the time for a question, in ms. By the length of what is read, so long ayahs are not harder for being long. */
R.timeFor = (k, v, right, D, by) => {
  const w = D.words; let n;
  if (k === 'where') { n = w(v); for (let j = 1; j < 3 && n < 14 && v + j <= 6236 && D.surah(v + j) === D.surah(v); j++) n += w(v + j); n = Math.min(n, 40); }
  else if (k === 'flow') n = Math.min(w(v), 35) + 24;
  else if (k === 'twins') n = (v > 1 && D.surah(v - 1) === D.surah(v) ? Math.min(w(v - 1), 35) : 0) + 3 * w(v);
  else n = Math.min(w(v), 30) + 16;
  return Math.round(1000 * (R.BASE[k] + (by === 'ayah' ? R.AYAH : 0) + R.PER_WORD * n) * Math.max(R.SHRINK_MIN, Math.pow(R.SHRINK, R.level(right) - 1)));
};
R.level = (right) => 1 + Math.floor((right || 0) / R.LEVEL_UP);
/* Spot the Spot, off: how many pages away. cr2 (Emad): being a page or two off should not cost a strike. In Blitz
   a guess simply adds its points: not right or wrong, and the run is left as it is. In Arcade one worth half the
   points or more (13 pages) is right; a guess is not a strike by itself: what it
   missed out of 5,000 comes off the round's Spot points, and when those run out that is a strike and they start
   again at 5,000. No answer in time misses all 5,000. */
R.spot = (off) => Math.round(R.RIGHT * Math.exp(-off / 20));
R.near = (off) => R.spot(off) >= R.RIGHT / 2;
R.missed = (off) => (off == null ? R.POOL : R.POOL - Math.round(R.POOL * Math.exp(-off / 20)));
/* A round so far, and what one answer does to it. a: {ok, base, ms, total, miss} (total: Arcade;
   spot: a Spot the Spot guess; miss: what it missed, in Arcade, from R.missed). Gives back what was won or lost, and whether it was a strike. */
R.fresh = (mode) => ({ comp: mode, score: 0, n: 0, right: 0, streak: 0, best: 0, strikes: 0, spots: 0, pool: R.POOL, left: R.BLITZ_MS });
R.apply = (g, a) => {
  const was = g.score, bl = g.comp === 'blitz', spot = !bl && a.spot; let extra = 0, struck = false;
  if (bl) g.left = Math.max(0, g.left - a.ms);
  g.n++;
  if (bl && a.spot) { g.spots++; g.score += a.base; return { extra, struck, lost: 0 }; }
  if (a.ok) {
    g.streak++; g.best = Math.max(g.best, g.streak); g.right++;
    extra = bl ? Math.min(R.RUN_MAX, (g.streak - 1) * R.RUN_STEP) : Math.round(R.SPEED * Math.max(0, a.total - a.ms) / a.total);
    g.score += a.base + extra;
  } else { g.streak = 0; if (bl) g.score = Math.max(0, g.score - R.WRONG); else struck = !spot; }
  if (spot) { g.pool -= a.miss; if (g.pool <= 0) { g.pool = R.POOL; struck = true; } }
  if (struck) g.strikes++;
  return { extra, struck, lost: Math.max(0, was - g.score) };
};
R.skip = (g, ms) => { g.left = Math.max(0, g.left - ms); g.streak = 0; };
/* The whole round from its answers: [[spare, pick, ms], …] in the order asked. pick: the page or the ayah (where,
   see R.spotBy), the ayah (flow, twins), the ending (ends), or null for a skip (Blitz) or no answer in time (Arcade). Gives the finished
   round, or a string saying what cannot be. */
R.replay = (mode, seed, answers, D) => {
  const g = R.fresh(mode), q = R.sequence(seed, D), whole = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi; let spares = 0, used = 0;
  for (let i = 0; i < answers.length; i++) {
    const a = answers[i]; if (!Array.isArray(a) || !whole(a[0], 0, 3) || !whole(a[2], 0, 6e5)) return 'answer ' + i;
    if (mode === 'blitz' ? used >= R.BLITZ_MS : g.strikes >= R.STRIKES) return 'over before ' + i;
    if ((spares += a[0]) > 6) return 'spares';
    const [sp, pick, ms] = a, { k, v } = sp ? q.spare(i, sp) : q.at(i);
    used += ms;
    if (mode === 'blitz' && used > R.BLITZ_MS + 400) return 'time';
    if (pick === null && mode === 'blitz') { R.skip(g, ms); continue; }
    if (pick !== null && (!whole(pick, 0, 6236) || ms < R.MIN_MS)) return 'answer ' + i;
    const by = k === 'where' ? R.spotBy(i) : null, real = k !== 'where' || pick === null || (pick > 0 && pick <= (by === 'page' ? 604 : 6236));
    if (!real) return 'answer ' + i;
    const off = by && pick !== null ? R.off(by, pick, v, D) : 0;
    const ok = pick !== null && (k === 'where' ? R.near(off) : k === 'flow' ? pick === v + 1 : k === 'twins' ? pick === v : pick === D.fam.get(v));
    const total = mode === 'arcade' ? R.timeFor(k, v, g.right, D, by) : 0;
    if (mode === 'arcade' && ms > total + 400) return 'time';
    R.apply(g, { ok, spot: k === 'where', miss: total && k === 'where' ? R.missed(pick === null ? null : off) : null, base: k === 'where' ? R.spot(off) : R.RIGHT, ms: total ? Math.min(ms, total) : ms, total });
  }
  g.used = used;
  return g;
};
return R;
})();
