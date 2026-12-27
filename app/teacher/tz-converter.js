/* ═══════════════════════════════════════════════════════════════════════
   tz-converter.js — TehfizTzConv — tc4
   Loaded by the teacher app only, from /app/teacher/tz-converter.js?v=tc4.

   tc4: name-sync.js keeps one line at the end of the list (data-tns-box):
   whether the names and time zones sync with the teacher's Google Drive.

   tc3: a student's time zone can be changed here: tap the name, then Change
   time zone. It is the setting in their Profile (TehfizSync.setStudentTz).

   tc2: "Student times". Every student by time zone in one window, in place
   of one student at a time. One moment is shown on every clock: change any
   clock (yours or theirs) or drag along any strip, and the rest follow.
   Night is 10 PM to 7 AM there, as in the lesson editor. Tap a name to set
   a lesson at that moment. A city or country can be looked up, and stays in
   the list until it is taken off (a new student, for example), with a short
   note.

   Opened from the menu, a key (Z unless changed), the time beside the linked
   student in the Session panel and the blue time in the Students list.

     TehfizTzConv.open({ sid })   sid: the student to start with, or nothing
     TehfizTzConv.close() · isOpen()

   A student with no time zone set counts as being in the teacher's, as
   everywhere else in the app. Archived students are left out.

   Self-contained:
     namespace     TehfizTzConv
     CSS           .tzc-* (injected once)
     DOM           #tzcRoot, appended to <body>
     localStorage  tehfiz_tz_places  {zone: when added}  follows the teacher
                                     (cloud-keys.js, src/sync.js)
                   tehfiz_tz_notes   {zone: text}  this device only: a note
                                     may hold a child's name
   Any element with data-tzlive="<zone>" has its text kept at the time there.
   Needs TehfizTime; uses TehfizSync.roster, TehfizProfile.nextOf / ttOf and
   TehfizLesson.open when they are there.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const TEHFIZ_TZCONV_VERSION = 'tc4';
const K_PLACES = 'tehfiz_tz_places', K_NOTES = 'tehfiz_tz_notes';
const MIN = 60000, NIGHT_FROM = 22 * 60, NIGHT_TO = 7 * 60, SNAP = 15 * MIN;
const T = () => window.TehfizTime;
const $ = (id) => document.getElementById(id);
const esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const readJ = (k) => { try { const o = JSON.parse(localStorage.getItem(k) || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };
const writeJ = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); return true; } catch { return false; } };

/* A country with many zones offers its best known ones first. */
const KNOWN = ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Phoenix', 'America/Toronto', 'America/Vancouver', 'America/Edmonton',
  'America/Winnipeg', 'America/Halifax', 'Australia/Sydney', 'Australia/Melbourne', 'Australia/Brisbane', 'Australia/Perth', 'Australia/Adelaide', 'Europe/Moscow',
  'Asia/Jakarta', 'Asia/Makassar', 'America/Sao_Paulo', 'America/Mexico_City', 'America/Buenos_Aires', 'Asia/Almaty', 'Asia/Shanghai', 'Europe/Madrid', 'Pacific/Auckland'];
const known = (z) => { const i = KNOWN.indexOf(z); return i < 0 ? KNOWN.length : i; };

let st = null;        // {at, live, sid, q, typing, rows, day, back, zq}   zq: what is typed while changing a time zone, else null
const strips = {};    // the drawn strip of a zone for one day: 'zone|day' → html

function css() {
  if ($('tzcCss')) return;
  const el = document.createElement('style'); el.id = 'tzcCss';
  el.textContent =
    '#tzcRoot{position:fixed;inset:0;z-index:1250;display:flex;align-items:flex-end;justify-content:center;background:rgba(23,25,28,.38);--tzc-night:color-mix(in srgb,var(--slate) 32%,var(--surface,#fff));}' +
    '#tzcRoot[hidden]{display:none;}' +
    '#tzcRoot *{box-sizing:border-box;}' +
    '.tzc-sheet{width:100%;max-width:760px;max-height:92vh;max-height:92dvh;background:var(--parchment);color:var(--ink);border-radius:16px 16px 0 0;' +
      'display:flex;flex-direction:column;overflow:hidden;box-shadow:0 -8px 28px rgba(0,0,0,.25);font-family:var(--ui-font);line-height:1.4;}' +
    '@media (min-width:700px){#tzcRoot{align-items:center;}.tzc-sheet{border-radius:14px;}}' +
    '.tzc-h{display:flex;align-items:center;gap:10px;padding:14px 16px 10px;}.tzc-h h2{flex:1;margin:0;font:600 20px/1.2 var(--ui-font);}' +
    '.tzc-b{height:40px;padding:0 14px;border:1px solid var(--border2);border-radius:9px;background:var(--surface,#fff);color:var(--ink);font:500 14px var(--ui-font);cursor:pointer;white-space:nowrap;}' +
    '.tzc-b.sq{width:40px;padding:0;font-size:17px;}' +
    '.tzc-b.on{border-color:var(--ink);background:var(--gold-pale);}' +
    '.tzc-b.go{background:var(--gold);color:var(--on-gold);border-color:var(--gold);font-weight:600;}' +
    '.tzc-b:disabled{opacity:.5;cursor:default;}' +
    '.tzc-tools{display:flex;flex-wrap:wrap;gap:8px;padding:0 16px 12px;}' +
    '.tzc-date{display:flex;align-items:center;gap:4px;}.tzc-date b{min-width:92px;text-align:center;font-size:14px;white-space:nowrap;}' +
    '.tzc-q{flex:1 1 200px;min-width:0;height:40px;padding:0 12px;border:1px solid var(--border2);border-radius:9px;background:var(--surface,#fff);color:var(--ink);font:400 16px var(--ui-font);}' +
    '.tzc-found{display:flex;flex-wrap:wrap;gap:6px;padding:0 16px 12px;}.tzc-found:empty{display:none;}' +
    '.tzc-found .tzc-b{height:auto;min-height:40px;padding:6px 14px;white-space:normal;text-align:left;}' +
    '.tzc-list{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 16px;}' +
    '.tzc-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 14px;padding:12px 0;border-top:1px solid var(--border);}' +
    '.tzc-info{display:flex;flex-direction:column;gap:7px;min-width:0;}' +
    '.tzc-l{display:flex;flex-wrap:wrap;align-items:baseline;gap:3px 10px;font-size:13px;color:var(--ink3);}.tzc-l>b{font-size:16px;color:var(--ink);}' +
    '.tzc-st{font-size:12.5px;font-weight:600;padding:1px 9px;border-radius:99px;white-space:nowrap;background:var(--green-bg);color:color-mix(in srgb,var(--green) 70%,var(--ink));}' +
    '.tzc-st.night{background:var(--tzc-night);color:var(--ink);}' +
    '.tzc-day.other{color:color-mix(in srgb,var(--red) 75%,var(--ink));font-weight:600;}' +
    '.tzc-ns{display:flex;flex-wrap:wrap;gap:6px;}' +
    '.tzc-n{min-height:32px;padding:3px 12px;border-radius:99px;border:1px solid var(--border2);background:var(--surface,#fff);color:var(--ink);font:400 14px var(--ui-font);cursor:pointer;max-width:100%;overflow-wrap:anywhere;}' +
    '.tzc-n[aria-pressed="true"]{background:var(--gold);color:var(--on-gold);border-color:var(--gold);}' +
    '.tzc-own{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;}' +
    '.tzc-note{flex:1 1 150px;max-width:300px;min-width:0;height:34px;padding:0 10px;border:1px solid var(--border2);border-radius:8px;background:var(--surface,#fff);color:var(--ink);font:400 14px var(--ui-font);}' +
    '@media (pointer:coarse){.tzc-note{font-size:16px;}.tzc-n{min-height:38px;}}' +
    '.tzc-lnk{border:0;background:none;padding:6px 2px;color:var(--ink2);font:500 13px var(--ui-font);text-decoration:underline;cursor:pointer;}' +
    '.tzc-clk,.tzc-in{height:42px;width:118px;padding:0 8px;border:1px solid var(--border2);border-radius:9px;background:var(--surface,#fff);color:var(--ink);font:500 17px "IBM Plex Mono",monospace;cursor:pointer;white-space:nowrap;text-align:center;}' +
    '.tzc-in{width:140px;cursor:text;}' +
    '.tzc-track{grid-column:1/-1;position:relative;height:30px;cursor:ew-resize;touch-action:pan-y;user-select:none;-webkit-user-select:none;}' +
    '.tzc-strip{position:absolute;inset:0;overflow:hidden;border:1px solid var(--border2);border-radius:7px;background:var(--surface,#fff);}' +
    '.tzc-strip i{position:absolute;top:0;bottom:0;background:var(--tzc-night);}' +
    '.tzc-strip span{position:absolute;top:0;bottom:0;border-left:1px solid var(--border2);padding-left:4px;font-size:11.5px;line-height:28px;color:var(--ink2);white-space:nowrap;}' +
    '.tzc-strip span.mid{border-left-color:var(--ink);}' +
    '.tzc-now{position:absolute;top:-3px;bottom:-3px;width:3px;margin-left:-1.5px;border-radius:2px;background:var(--ink);pointer-events:none;box-shadow:0 0 0 1.5px var(--parchment);}' +
    '.tzc-p{margin:0;padding:12px 0 14px;border-top:1px solid var(--border);font-size:12.5px;line-height:1.5;color:var(--ink3);}' +
    '.tzc-none{padding:14px 0;margin:0;font-size:14px;color:var(--ink2);}' +
    '.tzc-foot{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:11px 16px;padding-bottom:max(11px,env(safe-area-inset-bottom));background:var(--parchment2);border-top:1px solid var(--border2);font-size:13.5px;color:var(--ink2);}' +
    '.tzc-foot>div{flex:1 1 210px;min-width:0;}.tzc-foot>div b{display:block;font-size:15px;color:var(--ink);overflow-wrap:anywhere;}' +
    '.tzc-foot .tzc-zp{flex:1 1 100%;display:flex;flex-direction:column;gap:8px;}.tzc-zh{display:flex;align-items:center;gap:10px;}.tzc-zh b{flex:1;}' +
    '.tzc-zp .tzc-q{flex:none;width:100%;}' +
    '.tzc-zl{display:flex;flex-wrap:wrap;gap:6px;max-height:32vh;overflow-y:auto;overscroll-behavior:contain;padding:2px;}' +
    '.tzc-zl .tzc-b{height:auto;min-height:40px;padding:6px 13px;white-space:normal;text-align:left;}' +
    '.tzc-drive:not(:empty){padding:2px 0 14px;}' +
    '#tzcRoot :focus-visible{outline:2px solid var(--gold);outline-offset:2px;}';
  document.head.appendChild(el);
}

/* ── the moment, and the teacher's day around it ───────────────────────── */
const myZ = () => T().myTz();
function dayOf(ms) {
  const z = myZ(), p = T().partsIn(ms, z);
  return { from: T().zonedToMs(p.y, p.mo, p.d, 0, 0, z), to: T().zonedToMs(p.y, p.mo, p.d + 1, 0, 0, z) };
}
const dayNo = (p) => Math.round(Date.UTC(p.y, p.mo - 1, p.d) / 86400000);
const nowMin = () => Math.floor(Date.now() / MIN) * MIN;
const isNight = (p) => { const m = p.h * 60 + p.mi; return m >= NIGHT_FROM || m < NIGHT_TO; };
const two = (n) => String(n).padStart(2, '0');
function setAt(ms, live) { st.at = ms; st.live = !!live; }

/* The night and the hours of a zone along the teacher's day. Every zone sits
   on a quarter of an hour, so a walk in quarters finds the edges. */
function stripHtml(tz) {
  const key = tz + '|' + st.day.from;
  if (strips[key]) return strips[key];
  const len = st.day.to - st.day.from, pc = (ms) => ((ms - st.day.from) / len * 100).toFixed(3) + '%';
  let out = '', marks = '', open = null;
  for (let ms = st.day.from; ms <= st.day.to; ms += SNAP) {
    const p = T().partsIn(ms, tz), n = ms < st.day.to && isNight(p);
    if (n && open == null) open = ms;
    if (!n && open != null) { out += '<i style="left:' + pc(open) + ';width:' + ((ms - open) / len * 100).toFixed(3) + '%"></i>'; open = null; }
    if (ms < st.day.to && p.h % 6 === 0 && p.mi === 0) marks += '<span' + (p.h ? '' : ' class="mid"') + ' data-ms="' + ms + '" style="left:' + pc(ms) + '">' + esc(hourText(p.h)) + '</span>';
  }
  return (strips[key] = out + marks);
}
function hourText(h) {
  const is12 = /[ap]\.?\s?m/i.test(T().timeText(Date.UTC(2026, 0, 1, 13), 'UTC'));
  return is12 ? (h === 12 ? 'noon' : (h % 12 || 12) + (h < 12 ? ' am' : ' pm')) : two(h) + ':00';
}

/* ── who is where ──────────────────────────────────────────────────────── */
function students() {
  const s = window.TehfizSync;
  return (s && s.roster ? s.roster() : []).filter((x) => !x.archived)
    .map((x) => ({ id: x.id, label: x.name || x.account_name || x.code, code: x.code || '', tz: x.tz && T().validTz(x.tz) ? x.tz : '' }));
}
const picked = () => (st.sid ? students().find((s) => s.id === st.sid) || null : null);
/* One row a city; old and new names of a zone (Calcutta, Kolkata) are one. */
function rowsNow() {
  const by = new Map(), me = myZ(), key = (z) => z.split('/')[0] + '/' + T().city(z);
  const row = (z) => { const k = key(z); if (!by.has(k)) by.set(k, { tz: z, me: false, who: [], place: '' }); return by.get(k); };
  row(me).me = true;
  students().forEach((s) => row(s.tz || me).who.push(s));
  Object.keys(readJ(K_PLACES)).forEach((z) => { if (T().validTz(z)) row(z).place = z; });
  const list = [...by.values()];
  list.forEach((r) => { r.who.sort((a, b) => a.label.localeCompare(b.label)); r.off = T().offsetMin(st.at, r.tz); });
  return list.sort((a, b) => b.me - a.me || a.off - b.off || T().city(a.tz).localeCompare(T().city(b.tz)));
}
const hit = (r, q) => !q || T().zoneScore(r.tz, q) >= 2 || (r.place && String(readJ(K_NOTES)[r.place] || '').toLowerCase().includes(q)) ||
  r.who.some((s) => s.label.toLowerCase().includes(q) || s.code.toLowerCase().includes(q));

/* ── drawing ───────────────────────────────────────────────────────────── */
function rowHtml(r, i) {
  const city = T().city(r.tz), land = T().country(r.tz);
  const own = r.place && !r.who.length && !r.me;
  return '<div class="tzc-row" data-i="' + i + '">' +
    '<div class="tzc-info"><div class="tzc-l"><b>' + esc(city) + '</b><span>' + esc([land && land !== city ? land : '', r.me ? 'you' : ''].filter(Boolean).join(' · ')) + (r.me ? '' : (land && land !== city ? ' · ' : '') + '<span data-k="diff"></span>') + '</span>' +
      '<span class="tzc-st" data-k="st"></span><span class="tzc-day" data-k="day"></span></div>' +
      (r.who.length ? '<div class="tzc-ns">' + r.who.map((s) => '<button type="button" class="tzc-n" data-tzc="who" data-id="' + esc(s.id) + '" aria-pressed="' + (s.id === st.sid) + '">' + esc(s.label) + '</button>').join('') + '</div>' : '') +
      (own ? '<div class="tzc-own"><input class="tzc-note" data-tzcin="note" data-z="' + esc(r.place) + '" maxlength="80" placeholder="Note, e.g. new student" aria-label="' + esc('Note for ' + city) + '" value="' + esc(readJ(K_NOTES)[r.place] || '') + '">' +
        '<button type="button" class="tzc-lnk" data-tzc="drop" data-z="' + esc(r.place) + '">Take off the list</button></div>' : '') +
    '</div>' +
    '<div><button type="button" class="tzc-clk" data-tzc="type" data-k="clk" title="Type a time"></button></div>' +
    '<div class="tzc-track" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="1439" aria-label="' + esc('Time in ' + city + '. Arrow keys move it by 15 minutes') + '">' +
      '<div class="tzc-strip"></div><div class="tzc-now"></div></div>' +
  '</div>';
}
/* Zones for what is typed: a whole word or the start of one, best first. */
function lookUp(q) {
  return q.length < 2 ? [] : T().zones().map((z) => ({ z, n: T().zoneScore(z, q) })).filter((x) => x.n >= 2)
    .sort((a, b) => b.n - a.n || known(a.z) - known(b.z) || T().city(a.z).localeCompare(T().city(b.z))).map((x) => x.z);
}
function placeText(z) { const c = T().city(z), l = T().country(z); return c + (l && l !== c ? ', ' + l : ''); }
/* The list is built again only when who is in it changes; a new moment is
   written into what is there, so a drag keeps its strip and a field its caret. */
function drawList() {
  const box = $('tzcRows'); if (!box) return;
  const q = st.q.trim().toLowerCase();
  st.typing = null;
  const all = rowsNow();
  st.rows = all.filter((r) => hit(r, q));
  st.order = all.map((r) => r.tz).join();
  const have = new Set(all.map((r) => r.tz.split('/')[0] + '/' + T().city(r.tz)));
  const more = lookUp(q).filter((z) => !have.has(z.split('/')[0] + '/' + T().city(z)));
  $('tzcFound').innerHTML = more.slice(0, 6).map((z) => '<button type="button" class="tzc-b" data-tzc="add" data-z="' + esc(z) + '">+ ' + esc(placeText(z)) + '</button>').join('') + (more.length > 6 ? '<span class="tzc-p" style="border:0;padding:10px 0">and ' + (more.length - 6) + ' more; type more of the name</span>' : '');
  const anyone = students().length;
  box.innerHTML = st.rows.map(rowHtml).join('') +
    (!st.rows.length && !more.length ? '<p class="tzc-none">No student, city or country matches “' + esc(st.q.trim()) + '”. Try the country, or a bigger city nearby.</p>' : '') +
    (st.rows.length ? '<p class="tzc-p">Tap a clock to type a time, or drag along a strip, and the others follow. Shaded is 10 PM to 7 AM there. ' +
      (anyone ? 'A student with no time zone set is listed with you; tap the name to change it. ' : 'Your students appear here once you have some. ') +
      'To add a time zone without a student, look up its city or country above.' + (st.rows.some((r) => r.place && !r.who.length) ? ' Notes stay on this device.' : '') + '</p>' : '');
  drawTime();
}
function drawTime() {
  const r = $('tzcRoot'); if (!st || !r || r.hidden) return;
  st.day = dayOf(st.at);
  const me = T().partsIn(st.at, myZ()), frac = (st.at - st.day.from) / (st.day.to - st.day.from) * 100;
  $('tzcDate').textContent = T().dayText(st.at, myZ());
  r.querySelector('[data-tzc="now"]').classList.toggle('on', st.live);
  r.querySelectorAll('.tzc-row').forEach((el) => {
    const row = st.rows[+el.dataset.i], k = (n) => el.querySelector('[data-k="' + n + '"]');
    const p = T().partsIn(st.at, row.tz), night = isNight(p), shift = dayNo(p) - dayNo(me);
    const clk = k('clk'); if (clk) clk.textContent = T().timeText(st.at, row.tz);
    if (k('diff')) k('diff').textContent = T().diffText(row.tz, st.at);
    k('st').textContent = night ? 'Likely asleep' : 'Likely up'; k('st').classList.toggle('night', night);
    k('day').textContent = shift ? T().weekdayShort(st.at, row.tz) + (shift > 0 ? ', next day' : ', day before') : '';
    k('day').classList.toggle('other', !!shift);
    const strip = el.querySelector('.tzc-strip'), key = row.tz + '|' + st.day.from;
    if (strip.dataset.key !== key) { strip.innerHTML = stripHtml(row.tz); strip.dataset.key = key; }
    el.querySelector('.tzc-now').style.left = frac + '%';
    const w = strip.clientWidth || 1, x = frac / 100 * w;     // an hour's name is hidden while the line crosses it or it would be cut off
    strip.querySelectorAll('span').forEach((s) => { const a = parseFloat(s.style.left) / 100 * w; s.style.color = (x > a + 2 && x < a + 40) || a > w - 38 ? 'transparent' : ''; });
    const tr = el.querySelector('.tzc-track');
    tr.setAttribute('aria-valuenow', p.h * 60 + p.mi);
    tr.setAttribute('aria-valuetext', T().dayText(st.at, row.tz) + ' ' + T().timeText(st.at, row.tz));
  });
  drawFoot();
}
function nextLesson(id) {
  try { const P = window.TehfizProfile, o = P && P.nextOf ? P.nextOf(id) : null; return o ? +o.at : 0; } catch { return 0; }
}
function drawFoot() {
  const f = $('tzcFoot'); if (!f) return;
  const s = picked();
  if (!s) { f.hidden = !students().length; f.innerHTML = '<div>Tap a name to set a lesson at this time, or to change their time zone.</div>'; f.dataset.sid = ''; return; }
  f.hidden = false;
  if (st.zq != null) {
    if (f.dataset.sid === 'zone|' + s.id) return;
    f.dataset.sid = 'zone|' + s.id;
    f.innerHTML = '<div class="tzc-zp"><div class="tzc-zh"><b>' + esc(s.label + '’s time zone') + '</b><button type="button" class="tzc-lnk" data-tzc="zcancel">Cancel</button></div>' +
      '<input type="search" class="tzc-q" data-tzcin="zq" placeholder="City or country" aria-label="' + esc('City or country for ' + s.label) + '" autocomplete="off">' +
      '<div class="tzc-zl" id="tzcZones"></div></div>';
    return drawZones();
  }
  const z = s.tz || myZ(), past = st.at < Date.now() - 5 * MIN;
  if (f.dataset.sid !== s.id) {                     // built once a student, so a press is never lost to a redraw
    const n = nextLesson(s.id);
    f.dataset.sid = s.id;
    f.innerHTML = '<div><b>' + esc(s.label) + '</b><span data-k="ft"></span></div>' +
      (n ? '<button type="button" class="tzc-b" data-tzc="next" data-at="' + n + '">' + esc('Next lesson · ' + T().dayText(n, myZ()) + ' ' + T().timeText(n, myZ())) + '</button>' : '') +
      (window.TehfizSync && window.TehfizSync.setStudentTz ? '<button type="button" class="tzc-b" data-tzc="zone">Change time zone</button>' : '') +
      (window.TehfizLesson ? '<button type="button" class="tzc-b go" data-tzc="lesson">Set a lesson then</button>' : '');
  }
  f.querySelector('[data-k="ft"]').textContent = T().whenText(st.at, myZ()) + (T().sameOffset(z, myZ(), st.at) ? '' : ' for you · ' + T().whenText(st.at, z) + ' for ' + s.label);
  const go = f.querySelector('[data-tzc="lesson"]');
  if (go) { go.disabled = past; go.textContent = past ? 'That time has passed' : 'Set a lesson then'; }
}

/* What a student can be moved to: the places already in the window until
   something is typed, then what matches. */
function drawZones() {
  const box = $('tzcZones'), s = picked(); if (!box || !s) return;
  const q = st.zq.trim().toLowerCase(), all = q ? lookUp(q) : rowsNow().filter((r) => !r.me).map((r) => r.tz);
  const b = (z, t) => '<button type="button" class="tzc-b' + (z === s.tz ? ' on' : '') + '" data-tzc="zset" data-z="' + esc(z) + '" aria-pressed="' + (z === s.tz) + '">' + esc(t) + '</button>';
  box.innerHTML = (q ? '' : b('', 'Same as me')) + all.slice(0, 12).map((z) => b(z, placeText(z) + ' · ' + T().timeText(st.at, z))).join('') +
    (q.length > 1 && !all.length ? '<span>No match. Try the country, or a bigger city nearby.</span>' : '');
}

/* ── open and close ────────────────────────────────────────────────────── */
function open(o) {
  if (!T()) return;
  css();
  if (st) close();
  let r = $('tzcRoot');
  if (!r) {
    r = document.createElement('div'); r.id = 'tzcRoot'; r.hidden = true;
    document.body.appendChild(r);
    r.addEventListener('click', onClick); r.addEventListener('pointerdown', onDown); r.addEventListener('keydown', onKey);
    r.addEventListener('input', onInput); r.addEventListener('focusout', onOut);
  }
  Object.keys(strips).forEach((k) => delete strips[k]);
  st = { at: nowMin(), live: true, sid: (o && o.sid) || '', q: '', typing: null, rows: [], day: null, zq: null, back: document.activeElement };
  r.innerHTML = '<div class="tzc-sheet" role="dialog" aria-modal="true" aria-labelledby="tzcTitle">' +
    '<div class="tzc-h"><h2 id="tzcTitle">Student times</h2><button type="button" class="tzc-b sq" data-tzc="close" aria-label="Close">✕</button></div>' +
    '<div class="tzc-tools"><div class="tzc-date"><button type="button" class="tzc-b sq" data-tzc="prev" aria-label="Day before">‹</button><b id="tzcDate"></b><button type="button" class="tzc-b sq" data-tzc="nextday" aria-label="Next day">›</button></div>' +
      '<button type="button" class="tzc-b" data-tzc="now">Now</button>' +
      '<input type="search" class="tzc-q" data-tzcin="q" placeholder="Find a student, city or country" aria-label="Find a student, city or country" autocomplete="off"></div>' +
    '<div class="tzc-found" id="tzcFound"></div><div class="tzc-list" id="tzcList"><div id="tzcRows"></div><div class="tzc-drive" data-tns-box="mini"></div></div><div class="tzc-foot" id="tzcFoot"></div></div>';
  r.hidden = false;
  drawList();
  if (window.TehfizNameSync) window.TehfizNameSync.render();
  const n = st.sid && r.querySelector('.tzc-n[aria-pressed="true"]');
  if (n) n.closest('.tzc-row').scrollIntoView({ block: 'nearest' });
  (n || r.querySelector('[data-tzc="close"]')).focus({ preventScroll: true });
}
function close() {
  const r = $('tzcRoot'), back = st && st.back;
  st = null;
  if (window.TehfizNameSync) window.TehfizNameSync.render();
  if (r) { r.hidden = true; r.innerHTML = ''; }
  if (back && back.isConnected && back.focus) back.focus({ preventScroll: true });
}

/* ── what is pressed and typed ─────────────────────────────────────────── */
function addDay(n) {
  const p = T().partsIn(st.at, myZ());
  setAt(T().zonedToMs(p.y, p.mo, p.d + n, p.h, p.mi, myZ()));
}
function onClick(e) {
  if (e.target.id === 'tzcRoot') return close();
  const b = e.target.closest('[data-tzc]'); if (!b || !st) return;
  const a = b.dataset.tzc;
  if (a === 'close') return close();
  if (a === 'now') { setAt(nowMin(), true); return drawTime(); }
  if (a === 'prev' || a === 'nextday') { addDay(a === 'prev' ? -1 : 1); return drawTime(); }
  if (a === 'next') { setAt(+b.dataset.at); return drawTime(); }
  if (a === 'who') {
    st.sid = st.sid === b.dataset.id ? '' : b.dataset.id; st.zq = null;
    $('tzcList').querySelectorAll('.tzc-n').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.id === st.sid)));
    return drawFoot();
  }
  if (a === 'type') return typeInto(b);
  if (a === 'zone') { st.zq = ''; drawFoot(); $('tzcFoot').querySelector('.tzc-q').focus(); return; }
  if (a === 'zcancel') return leaveZone();
  if (a === 'zset') {
    const s = picked(); if (!s) return;
    window.TehfizSync.setStudentTz(s.id, b.dataset.z);     // kept with the name, as from the Profile
    clearFind(); st.zq = null; drawList();
    const n = $('tzcList').querySelector('.tzc-n[aria-pressed="true"]');
    if (n) { n.closest('.tzc-row').scrollIntoView({ block: 'nearest' }); n.focus({ preventScroll: true }); }
    say(b.dataset.z ? s.label + ' is now in ' + T().city(b.dataset.z) : s.label + ' is now in your time zone');
    return;
  }
  if (a === 'add') {
    const o = readJ(K_PLACES); o[b.dataset.z] = Date.now();
    if (!writeJ(K_PLACES, o)) return say('This browser’s storage is full, so the time zone was not kept');
    clearFind(); drawList();
    const i = st.rows.findIndex((r) => r.place === b.dataset.z), el = $('tzcList').querySelector('.tzc-row[data-i="' + i + '"]');
    if (el) { el.scrollIntoView({ block: 'nearest' }); const n = el.querySelector('.tzc-note'); if (n) n.focus({ preventScroll: true }); }
    return;
  }
  if (a === 'drop') {
    const o = readJ(K_PLACES), n = readJ(K_NOTES);
    delete o[b.dataset.z]; delete n[b.dataset.z];
    writeJ(K_PLACES, o); writeJ(K_NOTES, n);
    drawList(); document.querySelector('#tzcRoot .tzc-q').focus({ preventScroll: true });
    return;
  }
  if (a === 'lesson') {
    const s = picked(); if (!s || !window.TehfizLesson) return;
    const at = Math.round(st.at / (5 * MIN)) * 5 * MIN, len = usualLen(s.id);
    close();
    window.TehfizLesson.open({ sid: s.id, mode: 'save', draft: { at, ...(len ? { len } : {}) }, onDone: () => {} });
  }
}
function leaveZone() {
  st.zq = null; drawFoot();
  const b = $('tzcFoot').querySelector('[data-tzc="zone"]'); if (b) b.focus({ preventScroll: true });
}
function say(t) { if (typeof window.showToast === 'function') window.showToast(t); }
function clearFind() { st.q = ''; const q = document.querySelector('#tzcRoot .tzc-q'); if (q) q.value = ''; }
/* The student's usual lesson length, if their weekly days have one. */
function usualLen(id) {
  try {
    const P = window.TehfizProfile, tt = P && P.ttOf ? P.ttOf(id) : null;
    return Object.values((tt && tt.slots) || {}).map((x) => +(x && x.len) || 0).find((n) => n > 0) || 0;
  } catch { return 0; }
}
/* A clock turns into a time field while it is typed in. */
function typeInto(b) {
  const row = b.closest('.tzc-row'), z = st.rows[+row.dataset.i].tz, p = T().partsIn(st.at, z);
  const i = document.createElement('input');
  i.type = 'time'; i.className = 'tzc-in'; i.dataset.tzcin = 'time'; i.value = two(p.h) + ':' + two(p.mi);
  i.setAttribute('aria-label', 'Time in ' + T().city(z));
  st.typing = { z, y: p.y, mo: p.mo, d: p.d };       // the day there stays put while the hour is typed
  b.replaceWith(i); i.focus();
  if (i.showPicker && matchMedia('(pointer:coarse)').matches) try { i.showPicker(); } catch { /* not allowed here */ }
}
function onInput(e) {
  const f = e.target.dataset && e.target.dataset.tzcin; if (!f || !st) return;
  if (f === 'q') { st.q = e.target.value; return drawList(); }
  if (f === 'zq') { st.zq = e.target.value; return drawZones(); }
  if (f === 'note') {
    const n = readJ(K_NOTES), v = e.target.value.trim();
    if (v) n[e.target.dataset.z] = v; else delete n[e.target.dataset.z];
    writeJ(K_NOTES, n); return;
  }
  if (f === 'time' && /^\d\d:\d\d/.test(e.target.value) && st.typing) {
    const [h, m] = e.target.value.split(':').map(Number), t = st.typing;
    setAt(T().zonedToMs(t.y, t.mo, t.d, h, m, t.z)); drawTime();
  }
}
function onOut(e) {
  if (!st || !e.target.classList.contains('tzc-in') || !e.target.isConnected) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'tzc-clk'; b.dataset.tzc = 'type'; b.dataset.k = 'clk'; b.title = 'Type a time';
  const i = e.target; st.typing = null;
  setTimeout(() => { if (i.isConnected) { i.replaceWith(b); drawTime(); } });
}
/* A strip follows a sideways drag, or a tap. An up or down swipe on a phone
   scrolls the list (touch-action), and leaves the time alone. */
function onDown(e) {
  const tr = e.target.closest('.tzc-track'); if (!tr || !st || e.button) return;
  const x0 = e.clientX, touch = e.pointerType !== 'mouse'; let on = !touch;
  if (document.activeElement && document.activeElement.classList.contains('tzc-in')) document.activeElement.blur();
  if (!touch) { e.preventDefault(); tr.focus({ preventScroll: true }); }
  const day = st.day;
  const go = (x) => {
    if (!st) return;
    const b = tr.getBoundingClientRect(), f = Math.min(1, Math.max(0, (x - b.left) / (b.width || 1)));
    setAt(Math.min(day.to - SNAP, day.from + Math.round(f * (day.to - day.from) / SNAP) * SNAP)); drawTime();
  };
  try { tr.setPointerCapture(e.pointerId); } catch { /* already gone */ }
  const move = (ev) => { if (!on && Math.abs(ev.clientX - x0) > 5) on = true; if (on) go(ev.clientX); };
  const up = (ev) => { if (ev.type === 'pointerup') go(ev.clientX); ['pointermove', 'pointerup', 'pointercancel'].forEach((n, i) => tr.removeEventListener(n, i ? up : move)); };
  if (on) go(x0);
  tr.addEventListener('pointermove', move); tr.addEventListener('pointerup', up); tr.addEventListener('pointercancel', up);
}
function onKey(e) {
  if (!st) return;
  const c = e.target.classList;
  if (c.contains('tzc-track')) {
    const n = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -4, PageUp: 4 }[e.key];
    if (n) { e.preventDefault(); setAt((n > 0 ? Math.floor(st.at / SNAP) : Math.ceil(st.at / SNAP)) * SNAP + n * SNAP); drawTime(); }
  }
  if (e.key === 'Enter' && (c.contains('tzc-in') || c.contains('tzc-note'))) { e.preventDefault(); e.target.blur(); }
  if (e.key === 'Tab') {                             // stay in the window
    const all = [...$('tzcRoot').querySelectorAll('button:not(:disabled),input,[tabindex="0"]')].filter((x) => x.offsetParent);
    const a = all[0], z = all[all.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
}
// Escape closes this first, before the Students panel under it hears it.
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && st && !document.querySelector('dialog[open]')) { e.preventDefault(); e.stopImmediatePropagation(); if (st.zq != null) leaveZone(); else close(); }
}, true);
window.addEventListener('resize', () => { if (st) drawTime(); });

/* While it shows now, it keeps to now. The times elsewhere on the page too. */
function tick() {
  if (document.hidden || !T()) return;
  if (st && st.live && !st.typing && st.at !== nowMin()) { st.at = nowMin(); drawTime(); }
  document.querySelectorAll('[data-tzlive]').forEach((el) => {
    const t = T().timeText(Date.now(), el.dataset.tzlive);
    if (el.textContent !== t) el.textContent = t;
  });
}
setInterval(tick, 10000);
document.addEventListener('visibilitychange', tick);

window.TehfizTzConv = { open, close, isOpen: () => !!st, version: TEHFIZ_TZCONV_VERSION,
  refresh: () => { if (st && !st.typing && st.zq == null && !(document.activeElement && document.activeElement.classList.contains('tzc-note'))) drawList(); } };
})();
