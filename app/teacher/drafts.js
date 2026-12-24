/* ═══════════════════════════════════════════════════════════════════════════
   drafts.js — TehfizDrafts — dr1 (24 Dec 2026)

   Lessons not sent yet, on all the teacher's devices: start one on the laptop,
   finish it on the phone. The app goes on saving to the device first
   (lesson-store.js); this copies unsent lessons to the teacher's place on our
   server (POST /api/drafts, src/drafts.js) and brings back the others'.

   · Without the student's name. The lesson says which student by their id, and
     the name is put back from this device's own list.
   · Sent or deleted on one device, it stops being unsent on the others.
   · Changed on two devices: both are kept. The one here stays as it is; the
     other comes in as a second lesson, "(from another device)" after its name.
   · The lesson being taught is never changed under the teacher.
   · The newest 100 unsent lessons of the last 120 days. Older ones stay where
     they are.

   When: as the app opens, when it is returned to, every 2 minutes if something
   changed (every 5 otherwise), and when it is left.

   A lesson this page has seen that is gone from the store was deleted here,
   whichever button did it. One that is missing when the app opens was lost by
   the browser, and is fetched again.

   localStorage tehfiz_drafts {after, d: {id: {r: version, h: content, s: 'draft'|'sent'|'deleted', p: sent while leaving, x: to delete}}},
   a teacher's own (teacher-space.js). No DOM, no CSS.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const VERSION = 'dr1';
const KEY = 'tehfiz_drafts', DAY = 864e5, MAX = 100, DAYS = 120, PUTS = 10, GETS = 20;
const STEP_MS = 120000, PULL_MS = 5 * 60000, BACK_MS = 60000;
const S = () => window.TehfizSync || null;
const toast = (m) => { if (typeof showToast === 'function') showToast(m); };
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && v.d ? v : { after: 0, d: {} }; } catch { return { after: 0, d: {} }; } };
const save = (b) => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* full: worked out again next time */ } };
const me = () => { const c = window.TehfizTeacherCloud; return (c && c.who()) || null; };

const clean = (s) => { const c = { ...s }; delete c.student; delete c.studentName; return c; };
const hashOf = (s) => TehfizCloud.hash(JSON.stringify(clean(s)));
const whenOf = (s) => Date.parse(s.isoDate || '') || +s.id || 0;
const isOpen = (id) => typeof _currentSessionId !== 'undefined' && _currentSessionId != null && String(_currentSessionId) === String(id);
/* Open and being worked on: its clock runs, or it has marks not saved yet. */
const busyWith = (id) => isOpen(id) && ((window.TehfizLive && TehfizLive.isOn()) || !sessionSaved);
const nameOf = (sid) => { const s = sid && S().student(sid); return s ? s.name || '' : ''; };

const seen = new Set();          // lessons this page has seen in the store
let running = false, last = 0, failed = 0;

/* What there is here, and what of it the server has not got. */
function look(b) {
  const all = TehfizStore.all(), here = new Map(all.map((s) => [String(s.id), s]));
  seen.forEach((id) => { if (!here.has(id)) { seen.delete(id); if (b.d[id] && b.d[id].s === 'draft') b.d[id].x = 1; } });
  here.forEach((_, id) => { seen.add(id); if (b.d[id]) delete b.d[id].x; });
  const from = Date.now() - DAYS * DAY;
  const mine = all.filter((s) => S().sendState(s.id) === 'none' && whenOf(s) > from).sort((x, y) => whenOf(y) - whenOf(x)).slice(0, MAX);
  const put = [];
  mine.forEach((s) => { const id = String(s.id), k = b.d[id], h = hashOf(s); if (!k || k.s !== 'draft' || k.h !== h) put.push({ s, h, id }); });
  const del = Object.keys(b.d).filter((id) => b.d[id].x && b.d[id].s === 'draft');
  const lost = Object.keys(b.d).filter((id) => b.d[id].s === 'draft' && !b.d[id].x && !here.has(id));
  return { here, put, del, lost };
}
async function call(token, body, leaving) {
  const text = JSON.stringify(body);
  const r = await fetch(S().apiAddress() + '/api/drafts', { method: 'POST', keepalive: !!leaving, body: text,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token } });
  if (!r.ok) { failed = r.status === 429 || r.status === 401 ? 5 : failed + 1; return null; }
  failed = 0;
  return r.json();
}

/* A lesson from another device, taken in. */
function place(session, asId) {
  const s = { ...session, student: nameOf(session.studentId) };
  if (asId) { s.id = asId; s.originId = crypto.randomUUID ? crypto.randomUUID() : 'o-' + asId.toString(36); s.sessionName = s.range = ((s.sessionName || '') + ' (from another device)').trim(); }
  const list = TehfizStore.all().filter((x) => String(x.id) !== String(s.id)), w = whenOf(s);
  let i = list.findIndex((x) => whenOf(x) < w); if (i < 0) i = list.length;
  list.splice(i, 0, s);
  if (!putSessions(list)) return null;
  seen.add(String(s.id));
  return s;
}

async function round(pull) {
  const who = me(); if (!who) return;
  let b = load(), l = look(b), news = 0, copies = 0, more = false, turns = 0;
  const refused = new Set();
  if (!pull && !l.put.length && !l.del.length) { save(b); return; }
  let want = new Set(l.lost);
  do {
    const put = l.put.filter((x) => !refused.has(x.id)).slice(0, PUTS), get = [...want].slice(0, GETS);
    const d = await call(who.token, { after: b.after,
      put: put.map((x) => ({ id: x.s.id, rev: (b.d[x.id] || {}).r || 0, session: clean(x.s) })),
      del: l.del.map((id) => ({ id, rev: b.d[id].r })), get });
    if (!d || !d.ok) return;
    const still = me(); if (!still || still.id !== who.id) return;
    last = Date.now(); more = false; get.forEach((id) => want.delete(id));
    put.forEach((x) => { if (d.saved[x.id]) b.d[x.id] = { r: d.saved[x.id], h: x.h, s: 'draft' }; });
    (d.refused || []).forEach((id) => refused.add(String(id)));
    l.del.forEach((id) => { if (d.saved[id]) b.d[id] = { r: d.saved[id], s: 'deleted' }; });
    const here = look(b).here;

    for (const r of d.now) {
      const id = String(r.id), k = b.d[id], s = here.get(id);
      if (k && k.r === r.rev && !(r.state === 'draft' && k.s !== 'draft')) continue;
      if (r.state === 'draft') { want.add(id); continue; }
      const untouched = !s || (k && (k.h === hashOf(s) || k.p === hashOf(s)));
      if (r.state === 'sent') {
        if (s && r.server_id && S().sendState(id) === 'none') {
          S().markSent(id, r.server_id, r.student_id, r.rev); news++;
          if (untouched && !isOpen(id)) await freshen(r.server_id, s);      // what was sent, not what was here before it was finished there
          else if (!untouched) toast('“' + (s.sessionName || 'A lesson') + '” was sent from another device. Your change here is not in it: open it and send again if it should be.');
        }
        b.d[id] = { r: r.rev, s: 'sent' };
      } else {
        if (s && untouched && !isOpen(id)) { putSessions(TehfizStore.all().filter((x) => String(x.id) !== id)); seen.delete(id); news++; }
        b.d[id] = { r: r.rev, s: 'deleted' };                                 // changed here since, or open: it goes up again as a lesson of its own
      }
    }
    for (const g of d.got) {
      const id = String(g.id), k = b.d[id], s = here.get(id), h = hashOf(g.session);
      if (S().sendState(id) !== 'none') { b.d[id] = { r: g.rev, h, s: 'draft' }; continue; }
      if (!s) {
        if (k && k.x && (k.h === h || k.p === h)) { b.d[id] = { r: g.rev, h, s: 'draft', x: 1 }; continue; }   // deleted here: the next turn says so
        if (!place(g.session)) continue;                                      // not here, or changed on another device since it was deleted here
        news++;
      }
      else {
        const mine = hashOf(s);
        const untouched = k && (k.h === mine || k.p === h);
        if (mine !== h && (k && k.p === h)) { /* it is what this device sent as it was left; the change here is newer */ }
        else if (mine !== h) {
          if (untouched && busyWith(id)) continue;                            // later, when the lesson is over
          if (untouched) {
            const now = place(g.session); if (!now) continue;
            news++;
            if (isOpen(id)) await loadSessionIntoEditor(now);
          } else if (place(g.session, Math.floor(Date.now() / 1000) * 1000 + (copies++ % 1000))) { /* both kept */ } else continue;
        }
      }
      b.d[id] = { r: g.rev, h, s: 'draft' };
    }
    b.after = Math.max(b.after, d.next || 0);
    save(b); more = !!d.more;
    l = look(b); l.lost.forEach((id) => want.add(id));
  } while ((want.size || more || l.put.some((x) => !refused.has(x.id)) || l.del.length) && ++turns < 15);
  const old = Date.now() - 90 * DAY;
  Object.keys(b.d).forEach((id) => { if (b.d[id].s !== 'draft' && b.d[id].r < old) delete b.d[id]; });
  save(b);
  if ((news || copies) && typeof renderSessionsList === 'function') renderSessionsList();
  if (copies) toast(copies === 1 ? 'A lesson was changed on two devices. Both are in Sessions.' : copies + ' lessons were changed on two devices. Both of each are in Sessions.');
}
async function freshen(serverId, was) {
  try {
    const d = await S().api('/api/sessions/' + encodeURIComponent(serverId) + '/payload');
    const p = d && d.session; if (!p || !Array.isArray(p.mistakes)) return;
    place({ ...p, id: was.id, studentId: p.studentId || was.studentId });
  } catch { /* the copy here stays; the sent one is under Sent to students */ }
}

/* The page is being left: what fits in one small request, without waiting for the answer. */
function leave() {
  const who = me(); if (!who || running || !TehfizStore.isReady()) return;
  const b = load(), l = look(b), put = []; let size = 200;
  for (const x of l.put) { const one = { id: x.s.id, rev: (b.d[x.id] || {}).r || 0, session: clean(x.s) }, n = new Blob([JSON.stringify(one)]).size; if (size + n > 55000 || put.length >= PUTS) break; size += n; put.push(one); if (b.d[x.id]) b.d[x.id].p = x.h; else b.d[x.id] = { r: 0, h: '', s: 'draft', p: x.h }; }
  save(b);
  if (put.length || l.del.length) call(who.token, { after: b.after, put, del: l.del.map((id) => ({ id, rev: b.d[id].r })) }, true).catch(() => {});
}
function go(pull) {
  if (running || !window.TehfizStore || !window.TehfizCloud || !S() || navigator.onLine === false) return Promise.resolve();
  running = true;
  const work = () => TehfizStore.ready.then(() => round(pull));
  return (navigator.locks ? navigator.locks.request('tehfiz-drafts', work) : work()).catch((e) => console.warn('drafts:', e)).then(() => { running = false; });
}

/* Signing in is another module's, and takes a moment. */
let tries = 0; const t = setInterval(() => { if (me()) { clearInterval(t); go(true); } else if (++tries > 120) clearInterval(t); }, 1000);
setInterval(() => { if (document.visibilityState === 'visible' && Math.random() < 1 / (1 + failed)) go(Date.now() - last > PULL_MS); }, STEP_MS);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leave(); else if (Date.now() - last > BACK_MS) go(true); });
window.addEventListener('online', () => go(true));

window.TehfizDrafts = { version: VERSION, now: () => go(true) };
})();
