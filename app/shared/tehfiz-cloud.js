/* ═══════════════════════════════════════════════════════════════════════════
   tehfiz-cloud.js — TehfizCloud — c2 (24 Dec 2026)

   What someone set up in one browser is there in their next one. The apps go
   on keeping everything in the browser (localStorage), so they open at once
   and work offline; this module copies the listed keys to the person's place
   on our server (POST /api/sync, src/sync.js) and brings back what another
   device changed.

   Nothing else in the apps has to know: a change is found by comparing what is
   in the browser with what was last agreed with the server. Compared when the
   app opens, every 45 seconds while it is looked at, and when it is left.
   The network is used only when something changed, when the app opens or is
   returned to, and every 5 minutes while it stays open.

   Interface
     start({ who, keys, applied })
       who()      → null | {id, token}: whose browser this is now. id tells
                    people apart here: person(email) or 's:' + code
       keys       [{k, own?, map?, pick?, hold?, get?, set?}]
                    k      the key, here and on the server
                    own    already kept apart for each person in this browser
                    map    the value is a JSON object, merged entry by entry
                    pick   (entry, mine, theirs, changedHere) → the one to keep
                           when they differ
                    hold   () → true while a new value can't be taken in
                    get/set for what isn't one localStorage item;
                            get() → undefined leaves the key alone this time
       applied(keys)  after values from the server were written
     now()        compare and send now
     person(email)  a short id made from the address, for keys in this browser

   A value the server has wins the first time a browser meets a person. After
   that, both sides' changes are kept where they touch different entries, and
   the later one where they touch the same. A shared computer: the next
   person's own set-up replaces the last one's, and nothing of the last one's
   is taken for theirs.

   Names never go through here: the server takes only its own list of keys,
   and bill-to names and payment details are not on it (name-sync.js).

   localStorage: tehfiz_cloud:<id> {key: {r: version, h: hash | {entry: hash}}},
   tehfiz_cloud_on (whose set-up is in the shared keys now).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const VERSION = 'c2';
const PRE = 'tehfiz_cloud:', ON = 'tehfiz_cloud_on';
const LOOK_MS = 45000, PULL_MS = 5 * 60000, BACK_MS = 60000;
const L = localStorage;

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function readJ(k) { try { return JSON.parse(L.getItem(k) || 'null'); } catch { return null; } }
function hash(s) {                                   // cyrb53
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
const person = (email) => 'p:' + hash(String(email || '').trim().toLowerCase());


/* ── values ─────────────────────────────────────────────────────────────── */
// '' stands for "not set": a setting that was put back to its default.
function here(x) { try { const v = x.get ? x.get() : L.getItem(x.k); return v === undefined ? undefined : (v === null ? '' : String(v)); } catch { return undefined; } }
function write(x, v) {
  if (x.set) { x.set(v); return; }
  if (v === '') L.removeItem(x.k); else L.setItem(x.k, v);
}
function entries(v) { try { const o = v ? JSON.parse(v) : {}; return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } }
const hashes = (o) => { const out = {}; for (const e of Object.keys(o)) out[e] = hash(JSON.stringify(o[e])); return out; };
const mark = (x, v) => (x.map ? hashes(entries(v)) : hash(v));
function same(x, a, b) {
  if (!x.map) return a === b;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((e) => a[e] === b[e]);
}
/* Mine and theirs in one, given what both started from (hashes, or null when
   this browser never held this person's value). */
function merge(x, mine, theirs, from) {
  if (!x.map) return from != null && hash(mine) !== from ? mine : theirs;
  const m = entries(mine), t = entries(theirs), out = { ...t }, f = from && typeof from === 'object' ? from : null;
  for (const e of Object.keys(m)) {
    if (!has(t, e)) { if (!f || !has(f, e) || hash(JSON.stringify(m[e])) !== f[e]) out[e] = m[e]; continue; }   // else: deleted there, untouched here
    if (JSON.stringify(m[e]) === JSON.stringify(t[e])) continue;
    const changed = !!f && hash(JSON.stringify(m[e])) !== f[e];
    if (x.pick) out[e] = x.pick(e, m[e], t[e], changed);
    else if (changed) out[e] = m[e];
  }
  if (f && !x.pick) for (const e of Object.keys(f)) if (!has(m, e) && has(t, e) && hash(JSON.stringify(t[e])) === f[e]) delete out[e];   // deleted here
  return JSON.stringify(out);
}

/* A page can have two: its own keys and the Puzzles' (whose player can be
   someone else: a child's record open on a parent's phone). */
const all = [];
function start(cfg) {
const shared = cfg.keys.some((x) => !x.own);
let last = 0, running = null, again = false, failed = 0;

/* ── one round with the server ──────────────────────────────────────────── */
async function round(pull, leaving) {
  const me = cfg.who();
  if (!me || !me.id || !me.token) return;
  const K = PRE + me.id, base = readJ(K) || {}, was = L.getItem(ON);
  /* Someone else's set-up is in the shared keys (a shared computer): what is
     there now is not this person's doing, so it is not sent as a change. */
  const arriving = shared && !!was && was !== me.id;
  const specs = cfg.keys.map((x) => ({ ...x, v: here(x), b: arriving && !x.own ? null : base[x.k] || null }));
  const dirty = specs.filter((x) => x.v !== undefined && (x.b ? !same(x, mark(x, x.v), x.b.h) : x.v !== '' && !(arriving && !x.own)));
  if (!dirty.length && !pull && !arriving) return;
  const have = {}; specs.forEach((x) => { if (x.b && x.b.r) have[x.k] = x.b.r; });
  const body = JSON.stringify({ want: cfg.keys.map((x) => x.k), have, put: dirty.map((x) => ({ k: x.k, v: x.v, rev: x.b ? x.b.r : 0 })) });
  if (leaving && body.length > 60000) return;        // too much for a page that is closing: next time it opens
  let d = null;
  try {
    const r = await fetch('/api/sync', { method: 'POST', keepalive: !!leaving, body,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + me.token } });
    if (r.ok) d = await r.json(); else failed = r.status === 429 || r.status === 401 ? 5 : failed + 1;
  } catch { failed++; }                              // offline: the difference is still there next time
  if (!d || !d.ok) return;
  failed = 0; last = Date.now();
  const still = cfg.who();
  if (!still || still.id !== me.id) return;          // signed out, or in as someone else, meanwhile

  const next = readJ(K) || {}, applied = [];
  if (arriving) cfg.keys.forEach((x) => { if (!x.own) delete next[x.k]; });
  const rows = new Map((d.rows || []).map((r) => [r.k, r]));
  let more = false;
  for (const x of specs) {
    const r = rows.get(x.k);
    if (has(d.saved || {}, x.k)) { next[x.k] = { r: d.saved[x.k], h: mark(x, x.v) }; continue; }
    if (!r) {
      // Nothing there and it is the last person's: leave it, and don't take it for this one's until it changes.
      if (arriving && !x.own && x.v !== undefined) next[x.k] = { r: 0, h: mark(x, x.v) };
      continue;
    }
    if (x.hold && x.hold()) continue;                // asked for again next time: the version held is still the old one
    const mine = here(x), v = mine === undefined || (arriving && !x.own) ? r.v
      : (mine === '' && !x.b) ? r.v : merge(x, mine, r.v, x.b ? x.b.h : null);
    if (mine === undefined || !same(x, mark(x, v), mark(x, mine))) { try { write(x, v); applied.push(x.k); } catch { continue; } }
    next[x.k] = { r: r.rev, h: mark(x, r.v) };
    const now = here(x);
    if (now !== undefined && !same(x, mark(x, now), next[x.k].h)) more = true;    // both had changes: the two together go up
  }
  try { L.setItem(K, JSON.stringify(next)); if (shared) L.setItem(ON, me.id); } catch { /* full: found again next time */ }
  if (applied.length) tell(applied);
  if (more) again = true;
}
/* The apps already follow a change made in another tab; this is the same. */
function tell(keys) {
  for (const k of keys) { try { window.dispatchEvent(new StorageEvent('storage', { key: k, newValue: L.getItem(k), storageArea: L })); } catch (e) { console.error(e); } }
  if (cfg.applied) { try { cfg.applied(keys); } catch (e) { console.error(e); } }
}

function go(pull, leaving) {
  if (running) { again = again || !!pull; return running; }
  const work = async () => { let n = 0; do { again = false; await round(pull && !n, leaving); } while (again && ++n < 3); };
  // Two tabs of one browser: one at a time.
  running = (navigator.locks && !leaving ? navigator.locks.request('tehfiz-cloud', work) : work())
    .catch((e) => console.error(e)).then(() => { running = null; });
  return running;
}
function look() { if (document.visibilityState === 'visible' && navigator.onLine && Math.random() < 1 / (1 + failed)) go(Date.now() - last > PULL_MS); }

go(true);
setInterval(look, LOOK_MS);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') go(false, true);
  else if (Date.now() - last > BACK_MS) go(true);
});
window.addEventListener('online', () => go(true));
all.push(() => go(true));
}

window.TehfizCloud = { version: VERSION, start, now: () => Promise.all(all.map((f) => f())), person, hash,
  /* The keys every app has, as they are. */
  LOOK: [{ k: 'tehfiz_theme' }, { k: 'tehfiz_mode' }, { k: 'tehfiz_page_style' }, { k: 'tehfiz_page_style_framed' }, { k: 'tehfiz_page_spread' },
    { k: 'tehfiz_line_spacing' }, { k: 'tehfiz_mushaf' }, { k: 'tehfiz_clock' }, { k: 'tehfiz_keys', map: true }, { k: 'tehfiz_session_type_preset' }, { k: 'tehfiz_range_window' },
    { k: 'tehfiz_share_mode' }, { k: 'tehfiz_tour_seen' }, { k: 'tehfiz_open_on' }, { k: 'tehfiz_practice_prefs', map: true }] };
})();
