/* ═══════════════════════════════════════════════════════════════════════════
   cloud-keys.js — TehfizTeacherCloud — ck3 (27 Dec 2026)

   Which of a teacher's settings and records go with them to their next device,
   and how each is taken in when it changed elsewhere. The copying itself is
   /app/shared/tehfiz-cloud.js (TehfizCloud); unsent lessons are drafts.js;
   student names, bill-to names and payment details go through the teacher's
   own Google Drive (name-sync.js) and are not here.

   Only for an approved teacher, and only while what is in this browser is
   theirs (teacher-space.js).

   Loaded after TehfizSync, tehfiz-practice.js and tehfiz-cloud.js. Uses the app's
   loadSettings, rerender, mistakeTypesActive and the like when they are there.
   No storage of its own, no DOM, no CSS.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const VERSION = 'ck3';
const L = localStorage, RATE = 'tehfiz_rate_', DAY = 864e5;
const S = () => window.TehfizSync || null;
const readJ = (k) => { try { return JSON.parse(L.getItem(k) || 'null'); } catch { return null; } };

function who() {
  const s = S(), t = L.getItem('tehfiz_sync_teacher') ? readJ('tehfiz_sync_teacher') : null, token = L.getItem('tehfiz_sync_token');
  if (!s || !s.isActive() || !token || !t || !t.id || !t.email || !window.TehfizCloud) return null;
  if (window.TehfizSpace && TehfizSpace.foreign(t.id)) return null;
  return { id: TehfizCloud.person(t.email), token };
}
/* Nothing changes under a lesson being taught: it waits until it is over. */
const teaching = () => !!(window.TehfizLive && TehfizLive.isOn());

/* Rates are one item per student in the browser, one list on the server. */
const rates = {
  get: () => {
    const o = {};
    for (let i = 0; i < L.length; i++) { const k = L.key(i); if (k && k.startsWith(RATE)) { const v = readJ(k); if (v && typeof v === 'object') o[k.slice(RATE.length)] = v; } }
    return Object.keys(o).length ? JSON.stringify(o) : '';
  },
  set: (v) => {
    const o = JSON.parse(v || '{}');
    Object.keys(o).forEach((sid) => L.setItem(RATE + sid, JSON.stringify(o[sid])));
    Object.keys(L).filter((k) => k.startsWith(RATE) && !(k.slice(RATE.length) in o)).forEach((k) => L.removeItem(k));
  },
};
/* Lessons marked "not happening": {'<student>|<time>': when}. Old ones have done their work. */
const dismissed = {
  get: () => {
    const o = readJ('tehfiz_cal_dismissed'); if (!o) return '';
    const from = Date.now() - 120 * DAY;
    const keep = Object.keys(o).filter((k) => !(+k.split('|')[1] < from)).sort((a, b) => o[b] - o[a]).slice(0, 1000);
    return JSON.stringify(Object.fromEntries(keep.map((k) => [k, o[k]])));
  },
  set: (v) => L.setItem('tehfiz_cal_dismissed', v || '{}'),
};
/* A teacher's own wording for reminders. The student's name is a blank in it ({name}); if a name was typed
   in instead, the wording stays on this device. */
const wording = {
  get: () => {
    const v = L.getItem('tehfiz_remind_tpl'); if (!v) return '';
    const text = v.toLowerCase();
    const named = (S() ? S().roster() : []).some((s) => String(s.name || '').toLowerCase().split(/\s+/).some((w) => w.length > 2 && text.includes(w)));
    return named ? undefined : v;
  },
  set: (v) => { if (v) L.setItem('tehfiz_remind_tpl', v); else L.removeItem('tehfiz_remind_tpl'); },
};
const own = (k, more) => ({ k, own: true, ...more });

function keys() {
  const P = window.TehfizPractice && TehfizPractice.own;
  return TehfizCloud.LOOK.map((x) => ({ ...x, hold: teaching })).concat([
    { k: 'qrt4_settings', map: true, hold: teaching },
    { k: 'tehfiz_mistake_types_v1', hold: () => typeof _sessionHasMistakes === 'function' && _sessionHasMistakes() },
    { k: 'tehfiz_past', map: true }, { k: 'tehfiz_tour_done' }, { k: 'tehfiz_cal_fold' },
    own('tehfiz_profile_prompt_dismissed'), own('tehfiz_teach_hours'),
    own('tehfiz_tz_places', { map: true }),   // time zones without a student; their notes (tehfiz_tz_notes) stay on the device
    own('tehfiz_cal_dismissed', { map: true, ...dismissed }),
    own('tehfiz_invoice_defaults', { map: true }), own('tehfiz_inv_status', { map: true }), own('tehfiz_inv_range'),
    own('tehfiz_inv_lastend', { map: true, pick: (e, a, b) => (a > b ? a : b) }),
    own('tehfiz_mushaf_by', { map: true, hold: teaching }),
    own('invoice_rates', { map: true, ...rates }),
    own('tehfiz_remind_tpl', { map: true, ...wording }), own('tehfiz_remind_opts', { map: true }),
  ], P ? [
    own('practice_spots', { map: true, get: P.spots, set: P.setSpots, pick: (e, a, b) => ((a.t || 0) >= (b.t || 0) ? a : b) }),
    own('practice_log', { map: true, get: P.log, set: P.setLog, pick: (e, a) => a }),
  ] : []);
}

function applied(list) {
  const has = (k) => list.includes(k), call = (f, ...a) => { try { f(...a); } catch (e) { console.error(e); } };
  if (has('qrt4_settings') && typeof loadSettings === 'function') {
    const was = JSON.stringify([appSettings.showRuku, appSettings.latinNumerals, appSettings.showPageProgress]);
    call(loadSettings); call(_syncMushafPrefSwitches); call(_applyAutoscrollToggle, appSettings.autoscrollEnabled !== false); call(updateSettingsPreviews);
    if (was !== JSON.stringify([appSettings.showRuku, appSettings.latinNumerals, appSettings.showPageProgress])) call(rerender);
  }
  if (has('tehfiz_mistake_types_v1') && typeof _loadMistakeTypesActive === 'function') {
    mistakeTypesActive = _recomputeMistakeTypeColors(_loadMistakeTypesActive());
    call(renderMistakeTypeEditor);
  }
  if (has('tehfiz_session_type_preset') && typeof setSessionTypePreset === 'function') call(setSessionTypePreset, L.getItem('tehfiz_session_type_preset') || 'plain');
  if ((has('tehfiz_mushaf') || has('tehfiz_mushaf_by')) && window.TehfizMushaf) call(TehfizMushaf.sync);
  if (has('tehfiz_tz_places') && window.TehfizTzConv) call(TehfizTzConv.refresh);
  if (has('tehfiz_teach_hours') && typeof syncTeachHours === 'function') call(syncTeachHours);
}

if (window.TehfizCloud) TehfizCloud.start({ who, keys: keys(), applied });
window.TehfizTeacherCloud = { version: VERSION, who };
})();
