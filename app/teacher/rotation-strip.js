/* ═══════════════════════════════════════════════════════════════════════
   rotation-strip.js — TehfizRotation — rs2
   Loaded by the teacher app only, from /app/teacher/rotation-strip.js?v=rs2.

   rs2: the rotation as a floating window, openable from anywhere (key R,
   Menu → Revision rotation, the session panel's one-line button, the lesson
   editor's strip, the progress report). Drag it by its bar, resize it from
   the corner, minimise it to a pill; it keeps its place and size on this
   device. A student switcher in the bar; Juz / Pages switch (pages coloured
   by their own condition, worked out the report's way but page by page).
   What a juz or a run of pages is used for depends on where you are:
     - lesson editor open → it becomes that lesson's Old part;
     - a session for this student → Recite it (the session's Old segment);
     - otherwise → Start a session with it, or Plan it for the next lesson.
   The folded strip (html) stays in the lesson editor.

   The revision rotation where a lesson is planned: the student's old juz in
   order, each coloured by how due it is (the progress report's own bands:
   never verified, urgent, overdue, due a look, settled), with the days since
   it was last heard. Folded to one line by default ("Revision rotation ·
   Juz 20 due"); open, tapping a juz chooses it as the Old part.

   Used in two places, each with its own click handling:
     - the lesson editor, under What to recite (lesson-editor.js): the juz
       becomes the plan's Old recite segment;
     - the session panel, under the segments (index.html): the juz becomes an
       Old recite segment of the session.

   The ranking is TehfizProfile.oldRotation (p26), the same as the progress
   report's. Nothing here is saved; open or folded is remembered per place on
   this device only for the visit.

   html(id, place, selectedJuz) → '' when there is nothing to show (no
   student, no map, or no old juz). Clicks carry data-trs="fold" or
   data-trs="juz" data-j="N"; the host handles them, calling toggle(place).

   Self-contained: namespace window.TehfizRotation, CSS prefix .trs-.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const TEHFIZ_ROTATION_VERSION = 'rs2';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LABEL = { unknown: 'never verified', urgent: 'urgent', overdue: 'overdue', due: 'due a look', settled: 'settled' };
const open = {};    // place → true when unfolded (collapsed by default)

function pagesFor(id) {
  try {
    const P = window.TehfizProfile;
    const c = P && P.planFor ? P.planFor(id) : null;
    return c && c.map && c.map.pages || null;
  } catch (e) { return null; }
}
/* {pick, rows} from the shared ranking, or null. */
function data(id) {
  const P = window.TehfizProfile, pages = id && pagesFor(id);
  if (!P || !P.oldRotation || !pages) return null;
  const o = P.oldRotation(id, pages);
  if (!o) return null;
  const rows = (o.rows || [{ juz: o.juz, att: o.att || 'unknown', daysSince: o.daysSince, projected: o.projected }]).slice()
    .sort((a, b) => a.juz - b.juz);
  return { pick: o, rows };
}
function why(r) {
  if (!r) return '';
  return 'Juz ' + r.juz + ' · ' + (LABEL[r.att] || 'never verified') +
    (r.projected != null ? ' · condition ~' + r.projected : '') +
    (r.daysSince != null ? ' · heard ' + (r.daysSince === 0 ? 'today' : r.daysSince + ' day' + (r.daysSince === 1 ? '' : 's') + ' ago') : ' in a recorded lesson');
}
function html(id, place, selected) {
  injectCss();
  const d = data(id);
  if (!d) return '';
  const isOpen = !!open[place], p = d.pick;
  const head = '<button type="button" class="trs-head" data-trs="fold" aria-expanded="' + isOpen + '">' +
    '<span class="trs-t">Revision rotation</span>' +
    '<span class="trs-due">Juz ' + p.juz + ' due · ' + esc(LABEL[p.att] || 'never verified') + '</span>' +
    '<span class="trs-chev' + (isOpen ? ' open' : '') + '" aria-hidden="true">›</span></button>';
  if (!isOpen) return '<div class="trs">' + head + '</div>';
  const sel = selected != null ? selected : null;
  const shown = d.rows.find((r) => r.juz === sel) || d.rows.find((r) => r.juz === p.juz);
  return '<div class="trs open">' + head +
    '<div class="trs-hint">Tap a juz to make it the Old part.</div>' +
    '<div class="trs-strip">' + d.rows.map((r) =>
      '<button type="button" class="trs-j ' + esc(r.att || 'unknown') + (r.juz === sel ? ' on' : '') + (r.juz === p.juz ? ' next' : '') +
        '" data-trs="juz" data-j="' + r.juz + '" title="' + esc(why(r)) + '"><b>' + r.juz + '</b><small>' +
        (r.daysSince == null ? '—' : r.daysSince + 'd') + '</small></button>').join('') + '</div>' +
    '<div class="trs-key"><span><i class="unknown"></i>never verified</span><span><i class="urgent"></i>urgent</span>' +
      '<span><i class="overdue"></i>overdue</span><span><i class="due"></i>due a look</span><span><i class="settled"></i>settled</span></div>' +
    '<div class="trs-why">' + esc(why(shown)) + '</div>' +
    '<button type="button" class="trs-win" data-trs="openwin">Open in a window ↗</button>' +
  '</div>';
}
function toggle(place) { open[place] = !open[place]; }

function injectCss() {
  if (document.getElementById('trsCss')) return;
  const el = document.createElement('style');
  el.id = 'trsCss';
  el.textContent = `
.trs{border-top:.5px solid var(--border);margin-top:8px;padding-top:4px;}
.trs-head{display:flex;align-items:center;gap:8px;width:100%;min-height:34px;padding:4px 0;border:none;background:none;cursor:pointer;
  font:inherit;color:var(--ink);text-align:left;}
.trs-t{font-size:12px;font-weight:600;letter-spacing:.02em;}
.trs-due{font-size:12px;color:var(--ink3);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.trs-chev{color:var(--ink3);transition:transform .15s;}
.trs-chev.open{transform:rotate(90deg);}
.trs-hint{font-size:12px;color:var(--ink3);margin:2px 0 6px;}
.trs-strip{display:flex;flex-wrap:wrap;gap:5px;}
.trs-j{width:40px;min-height:42px;border-radius:7px;border:1.5px solid transparent;display:flex;flex-direction:column;align-items:center;
  justify-content:center;gap:1px;cursor:pointer;padding:2px 0;font:inherit;line-height:1.1;}
.trs-j b{font-size:13px;font-weight:600;}
.trs-j small{font-size:10px;opacity:.85;}
.trs-j.unknown{background:transparent;border:1.5px dashed var(--ink3);color:var(--ink2);}
.trs-j.urgent{background:#f7d4d2;color:#7a1f1b;}
.trs-j.overdue{background:#f6dccd;color:#73311a;}
.trs-j.due{background:#f5e3bf;color:#5f3d07;}
.trs-j.settled{background:#dcebc9;color:#2b4f0e;}
.trs-j.on{outline:2px solid var(--ink);outline-offset:1px;}
.trs-key{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:11px;color:var(--ink3);margin-top:7px;}
.trs-key i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px;}
.trs-key i.unknown{border:1px dashed var(--ink3);}
.trs-key i.urgent{background:#f7d4d2;}.trs-key i.overdue{background:#f6dccd;}.trs-key i.due{background:#f5e3bf;}.trs-key i.settled{background:#dcebc9;}
.trs-why{font-size:12px;color:var(--ink2);margin-top:5px;}
.trs-win{margin-top:6px;border:none;background:none;padding:0;color:var(--ink2);font:600 12px var(--ui-font);text-decoration:underline;text-underline-offset:2px;cursor:pointer;}
.trs-open{display:flex;align-items:center;gap:8px;width:100%;min-height:32px;padding:4px 0;border:none;background:none;cursor:pointer;font:inherit;color:var(--ink);text-align:left;}
.trs-open kbd{font:11px 'IBM Plex Mono',monospace;color:var(--ink3);border:.5px solid var(--border2);border-radius:4px;padding:0 4px;}
.trs-j.pg{width:30px;min-height:30px;font-size:11px;font-weight:600;}
.trw{position:fixed;z-index:1300;display:flex;flex-direction:column;background:var(--parchment);color:var(--ink);border:.5px solid var(--border2);
  border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.18);overflow:hidden;font-family:var(--ui-font);}
.trw-bar{display:flex;align-items:center;gap:6px;padding:6px 6px 6px 8px;border-bottom:.5px solid var(--border);cursor:move;touch-action:none;
  background:var(--parchment2);user-select:none;}
.trw-grip{color:var(--ink3);font-size:12px;letter-spacing:-2px;}
.trw-t{font-size:13px;font-weight:600;white-space:nowrap;}
.trw-bar select,.trw-jsel select{flex:1;min-width:0;max-width:180px;height:28px;border:.5px solid var(--border2);border-radius:6px;background:var(--parchment);
  color:var(--ink);font:13px var(--ui-font);padding:0 4px;}
.trw-ic{width:30px;height:30px;border:none;border-radius:6px;background:none;color:var(--ink2);font-size:15px;cursor:pointer;flex-shrink:0;}
.trw-ic:hover{background:var(--parchment3);}
.trw-body{flex:1;overflow:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px;}
.trw-sw{display:inline-flex;align-self:flex-start;border:.5px solid var(--border2);border-radius:6px;overflow:hidden;}
.trw-sw button{border:none;background:none;padding:4px 12px;font:600 12px var(--ui-font);color:var(--ink2);cursor:pointer;}
.trw-sw button.on{background:var(--ink);color:var(--parchment);}
.trw-jsel{display:flex;align-items:center;gap:8px;font-size:13px;flex-wrap:wrap;}
.trw-jsel select{flex:none;width:70px;}
.trw-dim{font-size:12px;color:var(--ink3);}
.trw-acts{display:flex;gap:6px;flex-wrap:wrap;}
.trw-btn{min-height:32px;padding:4px 12px;border-radius:6px;border:.5px solid var(--border2);background:var(--parchment);color:var(--ink2);font:600 13px var(--ui-font);cursor:pointer;}
.trw-btn.pri{background:var(--ink);color:var(--parchment);border-color:var(--ink);}
.trw-next{font-size:12px;color:var(--ink3);border-top:.5px solid var(--border);padding-top:6px;}
.trw-rs{position:absolute;right:0;bottom:0;width:22px;height:22px;cursor:nwse-resize;touch-action:none;
  background:linear-gradient(135deg,transparent 55%,var(--ink3) 55%,var(--ink3) 62%,transparent 62%,transparent 72%,var(--ink3) 72%,var(--ink3) 79%,transparent 79%);}
.trw-pill{position:fixed;z-index:1300;display:flex;align-items:center;gap:6px;padding:7px 12px 7px 8px;border-radius:18px;border:none;
  background:var(--ink);color:var(--parchment);font:600 12px var(--ui-font);box-shadow:0 6px 18px rgba(0,0,0,.22);cursor:pointer;touch-action:none;}
.trw-pill .trw-grip{color:inherit;opacity:.6;}
@media(max-width:640px){ .trw-rs{width:30px;height:30px;} .trw-ic{width:36px;height:36px;} .trw-bar{padding:6px;} }
[data-tz-mode="dark"] .trs-j.urgent{background:#5a2522;color:#f7d4d2;}
[data-tz-mode="dark"] .trs-j.overdue{background:#563020;color:#f6dccd;}
[data-tz-mode="dark"] .trs-j.due{background:#4c3a14;color:#f5e3bf;}
[data-tz-mode="dark"] .trs-j.settled{background:#2f4219;color:#dcebc9;}
`;
  document.head.appendChild(el);
}

/* ═══ rs2: page by page ════════════════════════════════════════════════
   The report rates whole juz. Here each page of one juz gets the same
   treatment on its own: the last full recitation that covered it, scored
   from that page's verses and mistakes (strengthInputs/strengthFromInputs),
   faded by the days since (rotationProjection) and banded (rotationBand).
   A page never recited in a scored lesson is "never verified". */
function pageCondition(lessons, juz) {
  const M = window.TehfizMap;
  if (!M || typeof pageBoundsAbs !== 'function' || typeof rotationBand !== 'function') return [];
  const p0 = M.juzStart(juz), p1 = M.juzEnd(juz), by = {};
  const chrono = typeof sessionsChrono === 'function' ? sessionsChrono(lessons || []) : (lessons || []);
  const now = new Date();
  chrono.forEach((ls) => {
    const d = typeof _sessDate === 'function' ? _sessDate(ls) : null;
    (ls.segments || []).forEach((sg) => {
      const o = segOrdered(sg);
      if (!keyValid(o.startKey) || !keyValid(o.endKey)) return;
      const [s1, a1] = o.startKey.split(':').map(Number), [s2, a2] = o.endKey.split(':').map(Number);
      const A = absVerse(s1, a1), Z = absVerse(s2, a2);
      const scorable = segmentScorable(sg);
      const inSeg = scorable ? mistakesInSegment(ls.segments, sg, ls.mistakes || []) : [];
      for (let p = p0; p <= p1; p++) {
        const b = pageBoundsAbs(p); if (!b) continue;
        const lo = Math.max(A, b.first), hi = Math.min(Z, b.last);
        if (hi < lo) continue;
        const e = by[p] || (by[p] = { page: p, last: null, score: null, scoredAt: null });
        e.last = d;
        if (scorable) {
          const ms = inSeg.filter((m) => { const pg = pageForVerse(m.surah, m.ayah); return pg === p; });
          const share = (hi - lo + 1) / (b.last - b.first + 1);
          const sc = strengthFromInputs(strengthInputs(ms, hi - lo + 1, share));
          if (sc != null) { e.score = sc; e.scoredAt = d; }
        }
      }
    });
  });
  const out = [];
  for (let p = p0; p <= p1; p++) {
    const e = by[p] || { page: p, last: null, score: null, scoredAt: null };
    const days = e.scoredAt ? daysBetween(e.scoredAt, now) : null;
    const proj = rotationProjection(e.score, days);
    out.push({ page: p, att: rotationBand(proj), projected: proj, daysSince: e.last ? daysBetween(e.last, now) : null });
  }
  return out;
}

/* ═══ rs2: the window ═══════════════════════════════════════════════════ */
const K_WIN = 'tehfiz_rot_win';
const W = { open: false, min: false, sid: null, mode: 'juz', juz: null, pa: null, pb: null };
const sync = () => window.TehfizSync || null;
const phone = () => window.matchMedia && matchMedia('(max-width: 640px)').matches;
function readPos() { try { return JSON.parse(localStorage.getItem(K_WIN) || 'null') || {}; } catch (e) { return {}; } }
function savePos(o) { try { localStorage.setItem(K_WIN, JSON.stringify(Object.assign(readPos(), o))); } catch (e) {} }
function rosterList() { return (sync() && sync().roster ? sync().roster() : []).filter((s) => !s.archived); }
function nameOf(id) { const s = rosterList().find((x) => x.id === id); return s ? (s.name || s.code) : ''; }
function lessonsFor(id) {
  const P = window.TehfizProfile;
  return P && P.lessonsOf ? P.lessonsOf(id) : (sync() && sync().localSessionsFor ? sync().localSessionsFor(id) || [] : []);
}
function ensureRoot() {
  let r = document.getElementById('trwRoot');
  if (!r) {
    r = document.createElement('div'); r.id = 'trwRoot';
    document.body.appendChild(r);
    r.addEventListener('click', onWinClick);
    r.addEventListener('change', (e) => { if (e.target && e.target.id === 'trwWho') { W.sid = e.target.value; W.juz = null; W.pa = W.pb = null; warm(); renderWin(); } });
    r.addEventListener('pointerdown', onPointerDown);
  }
  return r;
}
function warm() { try { if (window.TehfizProfile) { TehfizProfile.planFor(W.sid, () => renderWin()); if (TehfizProfile.warmLessons) TehfizProfile.warmLessons(W.sid); } } catch (e) {} }

/* What a pick is used for, here and now. */
function context() {
  if (window.TehfizLesson && TehfizLesson.isOpen && TehfizLesson.isOpen() && TehfizLesson.currentSid && TehfizLesson.currentSid() === W.sid) return 'lesson';
  const cur = sync() && sync().currentStudentId ? sync().currentStudentId() : null;
  return cur && cur === W.sid ? 'session' : 'none';
}
function pickRange() {
  const M = window.TehfizMap; if (!M) return null;
  if (W.mode === 'pages' && W.pa != null) {
    const a = Math.min(W.pa, W.pb == null ? W.pa : W.pb), b = Math.max(W.pa, W.pb == null ? W.pa : W.pb);
    const k = M.halvesKeys ? M.halvesKeys((a - 1) * 2, b * 2 - 1) : null;
    if (!k) return null;
    return { start: k[0], end: k[1], label: a === b ? 'p. ' + a : 'pp. ' + a + '–' + b, unit: 'page', utext: a === b ? String(a) : a + '-' + b };
  }
  const j = W.juz; if (j == null) return null;
  const k = M.juzKeys(j);
  return { start: k[0], end: k[1], label: 'Juz ' + j, unit: 'juz', utext: String(j) };
}
function use(how) {
  const r = pickRange(); if (!r) return;
  const seg = Object.assign({ type: 'old', mode: 'recite' }, r);
  if (how === 'lesson') { if (TehfizLesson.setOld) TehfizLesson.setOld(seg); renderWin(); return; }
  if (how === 'session') { if (typeof window.rotationToSession === 'function') window.rotationToSession(seg); renderWin(); return; }
  if (how === 'start') { if (typeof startSessionFromPlan === 'function' && startSessionFromPlan(W.sid, [seg])) { if (typeof window.showToast === 'function') window.showToast('New session for ' + nameOf(W.sid) + ' · ' + r.label); } renderWin(); return; }
  if (how === 'plan') { if (window.TehfizProfile && TehfizProfile.planOld) TehfizProfile.planOld(W.sid, seg); return; }
}

function renderWin() {
  const root = ensureRoot();
  injectCss();
  if (!W.open) { root.innerHTML = ''; return; }
  const pos = readPos(), ph = phone();
  if (W.min) {
    const d = data(W.sid), pk = d && d.pick;
    const pp = pos.pill || {};
    // The whole pill drags; a tap (no movement) opens the window again.
    root.innerHTML = '<button type="button" class="trw-pill" data-trw-drag="pill" style="' + placeStyle(pp, null) + '" aria-label="Open the revision rotation">' +
      '<span class="trw-grip" aria-hidden="true">\u22ee\u22ee</span>\u27f3 ' + (pk ? 'Juz ' + pk.juz + ' due' : 'Rotation') + '</button>';
    return;
  }
  const list = rosterList();
  const d = W.sid ? data(W.sid) : null;
  if (d && W.juz == null) W.juz = d.pick.juz;
  const ctx = context();
  const body = !W.sid ? '<div class="trw-dim">Pick a student above.</div>'
    : !d ? '<div class="trw-dim">No old juz on ' + esc(nameOf(W.sid) || 'this student') + '’s memorisation map yet.</div>'
    : bodyHtml(d, ctx);
  const st = placeStyle(ph ? (pos.phone || {}) : (pos.desk || {}), ph);
  root.innerHTML = '<div class="trw" role="dialog" aria-label="Revision rotation" style="' + st + '">' +
    '<div class="trw-bar" data-trw-drag="win"><span class="trw-grip" aria-hidden="true">⋮⋮</span>' +
      '<span class="trw-t">Revision rotation</span>' +
      '<select id="trwWho" aria-label="Student">' + (W.sid ? '' : '<option value="">Student…</option>') +
        list.map((s) => '<option value="' + esc(s.id) + '"' + (s.id === W.sid ? ' selected' : '') + '>' + esc(s.name || s.code) + '</option>').join('') + '</select>' +
      '<button type="button" class="trw-ic" data-trw="min" aria-label="Minimise">–</button>' +
      '<button type="button" class="trw-ic" data-trw="close" aria-label="Close">✕</button></div>' +
    '<div class="trw-body">' + body + '</div>' +
    '<div class="trw-rs" data-trw-drag="size" aria-hidden="true"></div></div>';
}
function bodyHtml(d, ctx) {
  const tabs = '<div class="trw-sw" role="group" aria-label="Show"><button type="button" data-trw="mode" data-v="juz" class="' + (W.mode === 'juz' ? 'on' : '') + '">Juz</button>' +
    '<button type="button" data-trw="mode" data-v="pages" class="' + (W.mode === 'pages' ? 'on' : '') + '">Pages</button></div>';
  let strip, line;
  if (W.mode === 'juz') {
    strip = '<div class="trs-strip">' + d.rows.map((r) => '<button type="button" class="trs-j ' + esc(r.att || 'unknown') + (r.juz === W.juz ? ' on' : '') +
      '" data-trw="juz" data-j="' + r.juz + '" title="' + esc(why(r)) + '"><b>' + r.juz + '</b><small>' + (r.daysSince == null ? '—' : r.daysSince + 'd') + '</small></button>').join('') + '</div>';
    line = why(d.rows.find((r) => r.juz === W.juz));
  } else {
    const jz = W.juz || d.pick.juz;
    const pages = pageCondition(lessonsFor(W.sid), jz);
    const a = W.pa == null ? null : Math.min(W.pa, W.pb == null ? W.pa : W.pb), b = W.pa == null ? null : Math.max(W.pa, W.pb == null ? W.pa : W.pb);
    strip = '<div class="trw-jsel">Juz <select id="trwJuz" aria-label="Juz">' + d.rows.map((r) => '<option value="' + r.juz + '"' + (r.juz === jz ? ' selected' : '') + '>' + r.juz + '</option>').join('') + '</select>' +
      '<span class="trw-dim">Tap a page, then another for a run.</span></div>' +
      '<div class="trs-strip trw-pages">' + pages.map((r) => '<button type="button" class="trs-j pg ' + esc(r.att) + (a != null && r.page >= a && r.page <= b ? ' on' : '') +
        '" data-trw="page" data-p="' + r.page + '" title="p. ' + r.page + ' · ' + esc(LABEL[r.att] || '') + (r.daysSince != null ? ' · heard ' + r.daysSince + 'd ago' : '') + '">' + r.page + '</button>').join('') + '</div>';
    const pr = pickRange();
    line = W.pa == null ? 'Juz ' + jz + ', page by page' : pr.label + ' of Juz ' + jz;
  }
  const r = pickRange();
  const acts = !r ? '' : ctx === 'lesson' ? '<button type="button" class="trw-btn pri" data-trw="use" data-how="lesson">Use in this lesson</button>'
    : ctx === 'session' ? '<button type="button" class="trw-btn pri" data-trw="use" data-how="session">Recite it</button>'
    : '<button type="button" class="trw-btn pri" data-trw="use" data-how="start">Start a session with it</button><button type="button" class="trw-btn" data-trw="use" data-how="plan">Plan for next lesson</button>';
  const next = d.rows.slice().sort((x, y) => {
    const RANK = { unknown: 0, urgent: 1, overdue: 2, due: 3, settled: 4 };
    return (RANK[x.att] ?? 0) - (RANK[y.att] ?? 0) || (x.projected ?? -1) - (y.projected ?? -1) || (y.daysSince ?? 1e9) - (x.daysSince ?? 1e9) || x.juz - y.juz;
  }).filter((x) => x.att !== 'settled').slice(0, 4);
  return tabs + strip +
    '<div class="trs-key"><span><i class="unknown"></i>never verified</span><span><i class="urgent"></i>urgent</span><span><i class="overdue"></i>overdue</span><span><i class="due"></i>due a look</span><span><i class="settled"></i>settled</span></div>' +
    '<div class="trs-why">' + esc(line || '') + '</div>' +
    (acts ? '<div class="trw-acts">' + acts + '</div>' : '') +
    (next.length ? '<div class="trw-next">Next due: ' + next.map((x) => 'Juz ' + x.juz + ' (' + esc(LABEL[x.att]) + ')').join(' · ') + '</div>' : '');
}
function placeStyle(p, ph) {
  const vw = innerWidth, vh = innerHeight;
  if (ph === null) {   // the pill
    const x = p.x != null ? Math.min(Math.max(4, p.x), vw - 140) : vw - 150, y = p.y != null ? Math.min(Math.max(4, p.y), vh - 44) : 70;
    return 'left:' + x + 'px;top:' + y + 'px;';
  }
  const w = Math.min(vw - 16, Math.max(260, p.w || (ph ? vw - 20 : 420))), h = Math.min(vh - 16, Math.max(200, p.h || (ph ? Math.round(vh * 0.5) : 360)));
  const x = Math.min(Math.max(8, p.x != null ? p.x : (ph ? 10 : vw - w - 24)), vw - w - 8);
  const y = Math.min(Math.max(8, p.y != null ? p.y : (ph ? vh - h - 12 : 80)), vh - h - 8);
  return 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;';
}

/* drag / resize: pointer events, so a finger works as well as a mouse */
let drag = null;
function onPointerDown(e) {
  const h = e.target.closest && e.target.closest('[data-trw-drag]');
  if (!h || e.target.closest('select,button:not(.trw-pill)')) {
    if (!(h && h.dataset.trwDrag === 'pill')) return;
  }
  const kind = h.dataset.trwDrag;
  const box = kind === 'pill' ? h : document.querySelector('#trwRoot .trw');
  if (!box) return;
  const r = box.getBoundingClientRect();
  drag = { kind, box, sx: e.clientX, sy: e.clientY, x: r.left, y: r.top, w: r.width, h: r.height, moved: false };
  try { h.setPointerCapture(e.pointerId); } catch (x) {}
  e.preventDefault();
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp, { once: true });
}
function onPointerMove(e) {
  if (!drag) return;
  const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
  if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
  const vw = innerWidth, vh = innerHeight;
  if (drag.kind === 'size') {
    drag.box.style.width = Math.min(vw - drag.x - 8, Math.max(260, drag.w + dx)) + 'px';
    drag.box.style.height = Math.min(vh - drag.y - 8, Math.max(200, drag.h + dy)) + 'px';
  } else {
    drag.box.style.left = Math.min(vw - drag.w - 4, Math.max(4, drag.x + dx)) + 'px';
    drag.box.style.top = Math.min(vh - drag.h - 4, Math.max(4, drag.y + dy)) + 'px';
  }
}
function onPointerUp() {
  window.removeEventListener('pointermove', onPointerMove);
  if (!drag) return;
  const d = drag; drag = null;
  const r = d.box.getBoundingClientRect();
  if (d.kind === 'pill') { savePos({ pill: { x: Math.round(r.left), y: Math.round(r.top) } }); if (!d.moved) { W.min = false; renderWin(); } return; }
  const key = phone() ? 'phone' : 'desk';
  savePos({ [key]: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } });
}

function onWinClick(e) {
  if (e.target && e.target.id === 'trwJuz') return;
  const t = e.target.closest('[data-trw]'); if (!t) return;
  const a = t.dataset.trw;
  if (a === 'close') return closeWin();
  if (a === 'min') { W.min = true; return renderWin(); }
  if (a === 'restore') return;                 // the pill opens on pointer-up, unless it was dragged
  if (a === 'mode') { W.mode = t.dataset.v; W.pa = W.pb = null; return renderWin(); }
  if (a === 'juz') { W.juz = +t.dataset.j; return renderWin(); }
  if (a === 'page') {
    const p = +t.dataset.p;
    if (W.pa == null || W.pb != null) { W.pa = p; W.pb = null; } else W.pb = p;
    return renderWin();
  }
  if (a === 'use') return use(t.dataset.how);
}
document.addEventListener('change', (e) => { if (e.target && e.target.id === 'trwJuz') { W.juz = +e.target.value; W.pa = W.pb = null; renderWin(); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && W.open && !W.min && document.getElementById('trwRoot') && document.getElementById('trwRoot').contains(document.activeElement)) closeWin(); });
window.addEventListener('resize', () => { if (W.open) renderWin(); });
window.addEventListener('tehfiz-rotation', () => { if (W.open) renderWin(); });

function openWin(sid) {
  const cur = sync() && sync().currentStudentId ? sync().currentStudentId() : null;
  const lessonSid = window.TehfizLesson && TehfizLesson.isOpen && TehfizLesson.isOpen() && TehfizLesson.currentSid ? TehfizLesson.currentSid() : null;
  const want = sid || lessonSid || cur || W.sid || (rosterList()[0] || {}).id || null;
  if (want !== W.sid) { W.juz = null; W.pa = W.pb = null; }
  W.sid = want; W.open = true; W.min = false;
  if (W.sid) warm();
  renderWin();
}
function closeWin() { W.open = false; W.min = false; renderWin(); }
function toggleWin(sid) { if (W.open && !W.min) closeWin(); else openWin(sid); }

/* The session panel's one-line opener (rs2: it no longer opens in place). */
function buttonHtml(id) {
  injectCss();
  const d = id ? data(id) : null;
  if (!d) return '';
  const k = window.TehfizKeys && TehfizKeys.list ? (TehfizKeys.list().find((x) => x.id === 'rotation') || {}).key : 'r';
  return '<button type="button" class="trs-open" data-trs="openwin" title="Open the revision rotation' + (k ? ' (' + esc(String(k).toUpperCase()) + ')' : '') + '">' +
    '<span class="trs-t">⟳ Rotation</span><span class="trs-due">Juz ' + d.pick.juz + ' due · ' + esc(LABEL[d.pick.att] || 'never verified') + '</span>' +
    (k ? '<kbd>' + esc(String(k).toUpperCase()) + '</kbd>' : '') + '</button>';
}

window.TehfizRotation = { version: TEHFIZ_ROTATION_VERSION, html, toggle, data, why, pageCondition,
  open: openWin, close: closeWin, toggleWindow: toggleWin, isOpen: () => W.open, buttonHtml };
})();
