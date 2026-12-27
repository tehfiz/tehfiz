/* ═══════════════════════════════════════════════════════════════════════
   teacher-space.js — TehfizSpace — sp4
   Loaded by the teacher app in <head>, before lesson-store.js and anything
   else that reads what a teacher keeps on this device.

   One browser, more than one teacher. What a teacher keeps here (students'
   names, lessons, lessons waiting to send, name sync, plans, invoices,
   messages) belongs to that teacher. Until v4_468 the next teacher to sign in
   took all of it over: the first one's student names were wiped by the new
   roster, their waiting lessons were refused and dropped, and name sync was
   turned on for the new account.

   Now, when a different teacher signs in, the first one's things are set
   aside in this browser under their teacher id, and come back when they sign
   in again. Signing out changes nothing: the lessons and names stay where the
   same teacher finds them (local-first).

   When: only as the page loads, before any other script has read a thing. A
   sign-in as someone else therefore stores the new sign-in and reloads.

   Lessons are in IndexedDB as well, too big to copy: each teacher after the
   first gets a database of their own (qrt4_db, read by lesson-store.js), and
   that name is set aside with the rest.

   Interface
     foreign(id)       true when this browser's things belong to someone else
     owns(id, email)   say whose they are (at sign-in)
     strangers(ids)    true when nobody is recorded as the owner, there are
                       student names here, and none of them is on the list the
                       server just sent: someone else's, so set them aside
     reclaim(ids)      true when things set aside with no owner are this teacher's
     note()            the message to show after a switch, once
   localStorage: tehfiz_space_owner {id, email}; tehfiz_space:<teacher id>:<key>
   sessionStorage: tehfiz_space_tab, tehfiz_space_note
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const VERSION = 'sp4';
const OWNER = 'tehfiz_space_owner', PRE = 'tehfiz_space:', TOKEN = 'tehfiz_sync_token', TEACHER = 'tehfiz_sync_teacher';
const TAB = 'tehfiz_space_tab', NOTE = 'tehfiz_space_note', LIVE = 'tehfiz_live_lesson', NOBODY = 'unknown';
/* A teacher's own. Look, keys, page style and the like belong to the device. */
const EXACT = ['tehfiz_sync_roster', 'tehfiz_sync_queue', 'tehfiz_sync_sent', 'tehfiz_sync_removed',
  'qrt4_sessions', 'qrt4_order', 'qrt4_gone', 'qrt4_db', 'tehfiz_drafts', LIVE,
  'tehfiz_cal_plans', 'tehfiz_cal_dismissed', 'tehfiz_teach_hours', 'tehfiz_invoice_defaults',
  'tehfiz_remind_tpl', 'tehfiz_remind_opts', 'tehfiz_profile_prompt_dismissed', 'tehfiz_admin_exclude', 'tehfiz_mushaf_by',
  'tehfiz_tz_places', 'tehfiz_tz_notes'];
const STARTS = ['tehfiz_names_', 'tehfiz_prof_', 'tehfiz_inv_', 'tehfiz_rate_', 'tehfiz_sent_'];
const theirs = (k) => EXACT.includes(k) || STARTS.some((p) => k.startsWith(p));

const L = localStorage;
function readJ(k) { try { return JSON.parse(L.getItem(k) || 'null'); } catch { return null; } }
const keys = () => Array.from({ length: L.length }, (_, i) => L.key(i)).filter(Boolean);
const signedAs = () => { const t = L.getItem(TOKEN) ? readJ(TEACHER) : null; return t && t.id ? t : null; };
const owner = () => readJ(OWNER);

/* Rename keys one at a time: taken out before it is put back under the new
   name, so a nearly full browser still has room. All of them or none. */
function rename(pairs) {
  const done = [];
  for (const [from, to] of pairs) {
    const v = L.getItem(from);
    try { L.removeItem(from); L.setItem(to, v); done.push([from, to, v]); } catch (e) {
      L.setItem(from, v);
      done.reverse().forEach(([f, t, x]) => { L.removeItem(t); L.setItem(f, x); });
      return false;
    }
  }
  return true;
}
function swap(from, to) {
  const out = PRE + from + ':', back = PRE + to + ':', all = keys();
  // Something already set aside under this id is older than what is here now.
  const aside = all.filter(theirs).map((k) => [k, out + k]), home = all.filter((k) => k.startsWith(back)).map((k) => [k, k.slice(back.length)]);
  if (!rename(aside)) return false;
  if (!rename(home)) { rename(aside.map(([a, b]) => [b, a])); return false; }
  if (!home.length) try { L.setItem('qrt4_db', 'tehfiz-' + to); } catch { /* the lessons then share a database, hidden by the order list */ }
  return true;
}

let msg = '';
function start() {
  const me = signedAs(), was = owner();
  if (me) {
    if (was && was.id !== me.id) {
      if (!swap(was.id, me.id)) {      // no room: leave everything with its owner, signed out
        L.removeItem(TOKEN); L.removeItem(TEACHER);
        sessionStorage.setItem(NOTE, 'This browser’s storage is full, so another teacher can’t sign in here. ' + (was.email || 'The first teacher') + '’s lessons are safe.');
        return;
      }
      msg = 'Signed in as ' + me.email + '. ' + (was.email ? was.email + '’s' : 'The previous teacher’s') + ' students and lessons are kept in this browser for when they sign in again.';
      sessionStorage.setItem(NOTE, msg);
    }
    if (!was || was.id !== me.id || was.email !== me.email) L.setItem(OWNER, JSON.stringify({ id: me.id, email: me.email }));
  }
  /* The lesson being recorded has a copy in the tab itself. It goes with its
     teacher: never into the next one's lessons. */
  const now = (owner() || {}).id || '', tab = sessionStorage.getItem(TAB);
  if (tab && now && tab !== now) {
    const live = sessionStorage.getItem(LIVE), k = PRE + tab + ':' + LIVE;
    if (live && !L.getItem(k)) try { L.setItem(k, live); } catch { /* full: its marks are in the lesson already */ }
    sessionStorage.removeItem(LIVE);
  }
  if (now) sessionStorage.setItem(TAB, now);
}
try { start(); } catch (e) { console.error(e); }

/* Another tab signed in as someone else: this page still holds the first
   teacher's lessons in memory. Nothing of that may be written into the next
   one's, so it stops writing and loads again. */
window.addEventListener('storage', (e) => {
  if (e.key !== TOKEN && e.key !== TEACHER && e.key !== OWNER) return;
  const me = signedAs(), tab = sessionStorage.getItem(TAB);
  if (!me || !tab || me.id === tab) return;
  const none = function () {}, real = { set: Storage.prototype.setItem, del: Storage.prototype.removeItem };
  Storage.prototype.setItem = function (k, v) { return this === L && theirs(String(k)) ? none() : real.set.call(this, k, v); };
  Storage.prototype.removeItem = function (k) { return this === L && theirs(String(k)) ? none() : real.del.call(this, k); };
  location.reload();
});

const rosterIds = (k) => (readJ(k) || []).filter((s) => s && s.id && s.name).map((s) => s.id);
window.TehfizSpace = {
  version: VERSION,
  foreign: (id) => { const o = owner(); return !!(o && id && o.id !== id); },
  owns: (id, email) => { try { L.setItem(OWNER, JSON.stringify({ id, email })); sessionStorage.setItem(TAB, id); } catch { /* full */ } },
  strangers: (ids) => { const mine = rosterIds('tehfiz_sync_roster'); return !owner() && mine.length > 0 && !mine.some((x) => ids.includes(x)); },
  reclaim: (ids) => {
    const k = PRE + NOBODY + ':';
    if (!rosterIds(k + 'tehfiz_sync_roster').some((x) => ids.includes(x)) || rosterIds('tehfiz_sync_roster').length || (readJ('qrt4_order') || []).length) return false;
    L.removeItem('qrt4_db');
    return rename(keys().filter((x) => x.startsWith(k)).map((x) => [x, x.slice(k.length)]).filter(([, b]) => { L.removeItem(b); return true; }));
  },
  setAside: () => L.setItem(OWNER, JSON.stringify({ id: NOBODY, email: '' })),
  note: () => { const n = sessionStorage.getItem(NOTE); sessionStorage.removeItem(NOTE); return n; },
};
})();
