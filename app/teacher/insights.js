/* ═══════════════════════════════════════════════════════════════════════════
   insights.js — TehfizInsights — in7 (25 Dec 2026)
   Loaded by the teacher app, from /app/teacher/insights.js?v=in7.

   Admin → Overview, People and Puzzles: who is using what (Emad, 23 Dec);
   Recitation: where students slip, and what teachers type and change.
   Draws from GET /api/admin/insights/… (API src/insights.js, migration 0028),
   which only the owner can read.

     TehfizInsights.render(view, host, ctx)
        view  'overview' | 'people' | 'puzzles' | 'recitation'
        ctx   { api(path, opts), teachers() → [], errHtml(msg), netMsg,
                go(tab, {filter, query, id}), sessions(studentId, code) }
     TehfizInsights.open(kind, id)  the next render('people') opens this person
     TehfizInsights.actions(view)   HTML for beside the section's title
     TehfizInsights.reset()         forget everything fetched (admin opened,
                                    or Refresh pressed)
     TehfizInsights.leave()         forget the open person and the filters
                                    (a section picked in the menu starts afresh)

   Counts on Overview are counts of rows in People: each links to its list.
   Students are codes everywhere here; the server has no names for them.

   in7: Read earlier lessons writes only what the page needs, not every lesson's numbers again.
   in6: Recitation (it was a plain list in index.html): the 30 juz, one juz page by page, how much
        help each kind of mistake took, tajweed, and Custom options: the mistake types and
        interventions teachers type, and the types they add or switch off (migration 0035).
        Lists on a narrow screen are two-line rows; the whole row opens the person.
   in5: only the words on Spot the Spot (13 pages).
   in4: Blitz and Arcade: their rounds and answer times, and the leaderboard's players, whom the
        owner can take off it and put back, and rounds held back for being too quick (migration 0033).
   in3: Puzzles shows how long answers take (puzzle_times, migration 0031).

   Self-contained: CSS prefix .tin-, clicks through [data-tin].
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
if (window.TehfizInsights) return;
const VERSION = 'in7';

let ctx = null, host = null, view = 'overview';
let days = 30, seq = 0;
let cache = {};
let R = { days: 90, tab: 'mistakes', juz: null, busy: '', said: '' };   // Recitation: period (0 = all time), page, juz open
let P = { type: 'all', flag: '', q: '', show: 60, open: null };   // People: filters, and the person open

const off = () => -new Date().getTimezoneOffset();
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n) => Math.round(Number(n) || 0).toLocaleString('en');
const plural = (n, one, many) => num(n) + ' ' + (Number(n) === 1 ? one : many || one + 's');
const pct = (a, b) => (b ? Math.round((a / b) * 100) + '%' : '–');
const DAY = 864e5;
function dayStart(ms) { const d = new Date(ms); d.setHours(0, 0, 0, 0); return +d; }
function ago(ms) {
  if (!ms) return 'Never';
  const d = Math.round((dayStart(Date.now()) - dayStart(ms)) / DAY);
  if (d <= 0) return 'Today';
  if (d === 1) return 'Yesterday';
  if (d < 21) return d + ' days ago';
  if (d < 70) return Math.round(d / 7) + ' weeks ago';
  return date(ms);
}
const date = (ms) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const lastDays = () => 'last ' + days + ' days';

/* ── data ───────────────────────────────────────────────────────────────── */

async function get(name, params) {
  const url = '/api/admin/insights/' + name + '?' + new URLSearchParams(Object.assign({ days, off: off() }, params || {}));
  if (!cache[url]) cache[url] = await ctx.api(url);
  return cache[url];
}
function fail(err) {
  const m = err.network ? ctx.netMsg : err.status === 404 ? 'The server does not have insights yet: deploy the API that came with this version.' : err.message;
  host.innerHTML = '<div class="tin">' + ctx.errHtml(m) + '</div>';
}

/* ── pieces ─────────────────────────────────────────────────────────────── */

const btn = (act, label, on, data) => '<button class="tin-btn' + (on ? ' on' : '') + '" data-tin="' + act + '"' +
  (on === undefined ? '' : ' aria-pressed="' + !!on + '"') + (data || '') + '>' + label + '</button>';
const daysSeg = () => '<span class="tin-seg" role="group" aria-label="Period">' + [7, 30, 90].map((d) => btn('days', d + ' days', d === days, ' data-v="' + d + '"')).join('') + '</span>';
const card = (title, sub, inner, cls) => '<section class="tin-card ' + (cls || '') + '"><h3>' + title + '</h3>' + (sub ? '<p class="tin-sub">' + sub + '</p>' : '') + inner + '</section>';
const tile = (label, value, sub, extra) => '<div class="tin-tile"><span>' + label + '</span><b>' + value + '</b><i>' + sub + '</i>' + (extra || '') + '</div>';
const code = (c) => '<span class="tin-code">' + esc(c) + '</span>';

function spark(v, what) {
  if (v.length < 2) return '';
  const m = Math.max(1, ...v), pts = v.map((x, i) => [4 + (i * 112) / (v.length - 1), 30 - (24 * x) / m]);
  const e = pts[pts.length - 1];
  return '<svg class="tin-spark" viewBox="0 0 122 34" role="img" aria-label="' + esc(what + ', from ' + v[0] + ' to ' + v[v.length - 1]) + '"><polyline points="' +
    pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '"/><circle cx="' + e[0].toFixed(1) + '" cy="' + e[1].toFixed(1) + '" r="4"/></svg>';
}

/* Twelve Monday weeks, ending with this one. rows: [{day:'YYYY-MM-DD', n}] */
function weeks(rows) {
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const mon = new Date(t); mon.setDate(t.getDate() - ((t.getDay() + 6) % 7));
  const out = [];
  for (let i = 11; i >= 0; i--) { const d = new Date(mon); d.setDate(mon.getDate() - 7 * i); out.push({ at: d, n: 0 }); }
  rows.forEach((r) => {
    const [y, m, d] = r.day.split('-').map(Number), x = new Date(y, m - 1, d);
    for (let i = 11; i >= 0; i--) if (x >= out[i].at) { out[i].n += r.n; return; }
  });
  return out;
}
function niceTop(m) {
  if (m <= 4) return 4;
  const p = Math.pow(10, Math.floor(Math.log10(m)));
  return [1, 2, 4, 6, 8, 10].map((k) => k * p).find((k) => k >= m && k % 2 === 0) || 10 * p;
}
function weekChart(rows, one) {
  const w = weeks(rows), max = Math.max(...w.map((x) => x.n));
  if (!max) return '<p class="tin-none">None in the last 12 weeks.</p>';
  const top = niceTop(max), W = 640, H = 180, b = (W - 48) / 12, lab = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  let s = '';
  [0, top / 2, top].forEach((g) => { const y = 150 - (g / top) * 126; s += '<line x1="40" x2="' + W + '" y1="' + y + '" y2="' + y + '"/><text x="32" y="' + (y + 4) + '" text-anchor="end">' + num(g) + '</text>'; });
  w.forEach((x, i) => {
    const cx = 48 + b * i + b / 2, h = Math.max(x.n ? 3 : 0, (x.n / top) * 126), y = 150 - h, r = Math.min(4, h);
    const tip = 'Week of ' + lab(x.at) + (i === 11 ? ' (so far)' : '') + ': ' + plural(x.n, one);
    s += '<g class="tin-col"><rect class="hit" x="' + (cx - b / 2) + '" y="14" width="' + b + '" height="140"/>' +
      (h ? '<path d="M' + (cx - 12) + ' 150V' + (y + r) + 'q0 -' + r + ' ' + r + ' -' + r + 'h' + (24 - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'V150z"/>' : '') +
      '<title>' + tip + '</title></g>';
    if (i === 11 && x.n) s += '<text class="v" x="' + cx + '" y="' + (y - 5) + '" text-anchor="middle">' + num(x.n) + '</text>';
    if (i % 2) s += '<text x="' + cx + '" y="170" text-anchor="middle">' + lab(x.at) + '</text>';
  });
  return '<svg class="tin-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(one + 's each week for 12 weeks: ' + w.map((x) => x.n).join(', ')) + '">' + s + '</svg>';
}
function bars(items, one) {   // [[label, n]]
  const m = Math.max(1, ...items.map((x) => x[1]));
  return '<div class="tin-bars">' + items.map(([l, n]) => '<div title="' + esc(l + ': ' + plural(n, one)) + '"><span>' + esc(l) + '</span><span class="b"><i style="width:' + ((n / m) * 82).toFixed(1) + '%"></i><b>' + num(n) + '</b></span></div>').join('') + '</div>';
}
/* A table on a wide screen; on a phone each row is a block, its cells labelled. */
function table(head, rows, cls) {
  return '<table class="tin-t ' + (cls || '') + '"><thead><tr>' + head.map((h) => '<th scope="col">' + h + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map((r) => '<tr><th scope="row">' + r[0] + '</th>' + r.slice(1).map((c, i) => '<td data-l="' + esc(head[i + 1]) + '">' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
}

/* The same list for a narrow screen: two lines a row. r: {t, r, s, d}: title, the figure on the
   right, the second line, and the data- attributes that make the whole row a button. */
const slim = (rows) => '<div class="tin-slim">' + rows.map((r) => {
  const tag = r.d ? 'button' : 'div';
  return '<' + tag + (r.d ? ' ' + r.d : '') + '><span class="a"><b>' + r.t + '</b><span>' + r.r + '</span></span>' + (r.s ? '<i>' + r.s + '</i>' : '') + '</' + tag + '>';
}).join('') + '</div>';
const both = (head, rows, small, cls) => '<div class="tin-wide">' + table(head, rows, cls) + '</div>' + slim(small);

/* ── overview ───────────────────────────────────────────────────────────── */

const T_USE = { lessons: 'Sent a lesson', times: 'Have lesson times set', names: 'Have name sync on', grades: 'Gave their own grade', cal: 'Calendar link read', checks: 'Checked practice spots', app: 'Used a connected app' };
const S_USE = { opened: 'Opened the student app', map: 'Have a memorisation map', practice: 'Practised by themselves', scal: 'Calendar link read' };

function overviewHtml(d) {
  const c = d.counts, i = { 7: 0, 30: 1 }[days];
  const t = (k) => (i === undefined ? '' : spark(d.trend.filter((x) => x[k]).map((x) => x[k][i]), 'Active each day'));
  const look = [
    ['waiting', d.look.waiting, 'Waiting for your approval', 'New teachers who cannot send lessons yet.'],
    ['never', d.look.never, 'Approved, never sent a lesson', d.look.invited ? num(d.look.invited) + ' of them never signed in.' : 'All have signed in at least once.'],
    ['quiet', d.look.quiet, 'Teachers gone quiet', 'Used to send lessons, none for 3 weeks.'],
    ['unopened', d.look.unopened, 'Codes never signed in', 'The student has not opened the app.'],
  ].filter((x) => x[1]);
  const lo = d.leftOut, inList = new Set(lo.teachers.map((x) => x.id));
  const more = (ctx.teachers() || []).filter((x) => !inList.has(x.id)).sort((a, b) => a.email.localeCompare(b.email));
  return '<div class="tin-tiles">' +
      tile('Teachers', num(c.teacher[0]), 'active, of ' + num(c.teacher[1]) + ' approved', t('teacher')) +
      tile('Students', num(c.student[0]), 'active, of ' + plural(c.student[1], 'code'), t('student')) +
      tile('Adult learners', num(c.learner[0]), 'active, of ' + num(c.learner[1]), t('learner')) +
      tile('Parents', num(c.parent[0]), 'active, of ' + num(c.parent[1]), t('parent')) +
      tile('Puzzle players', num(c.player[0]), 'signed-in adults', t('player')) +
    '</div>' +
    (d.trend.length < 2 && days !== 90 ? '<p class="tin-sub">Trend lines appear here from the second day after this went live.</p>' : '') +
    '<div class="tin-row">' + card('Lessons sent each week', 'Last 12 weeks', weekChart(d.lessons, 'lesson'), 'w3') +
      card('Worth a look', '', look.length ? '<div class="tin-look">' + look.map((x) =>
        '<button data-tin="look" data-v="' + x[0] + '"><b>' + num(x[1]) + '</b><span><u>' + x[2] + '</u><i>' + x[3] + '</i></span></button>').join('') + '</div>' : '<p class="tin-none">Nothing needs you.</p>', 'w2') + '</div>' +
    '<div class="tin-row">' + card('What teachers use', 'Teachers, ' + lastDays(), bars(d.teacherUse.map(([k, n]) => [T_USE[k], n]), 'teacher')) +
      card('What students use', 'Students and adult learners, ' + lastDays(), bars(d.studentUse.map(([k, n]) => [S_USE[k], n]), 'student')) + '</div>' +
    card('Left out of these numbers', 'For your own and test accounts. Their students and their own puzzle rounds are left out too. Puzzle totals have no names, so nobody can be taken out of those.',
      '<div class="tin-chips">' + (lo.teachers.map((x) => '<span class="tin-out">' + esc(x.email) + '<button data-tin="outdel" data-id="' + esc(x.id) + '" aria-label="Count ' + esc(x.email) + ' again">✕</button></span>').join('') || '<span class="tin-sub">Nobody is left out.</span>') +
      (more.length ? '<select class="tin-in" data-tin-out aria-label="Leave out another teacher"><option value="">Leave out another teacher…</option>' + more.map((x) => '<option value="' + esc(x.id) + '">' + esc(x.email) + '</option>').join('') + '</select>' : '') + '</div>');
}
async function setOut(ids) {
  try { await ctx.api('/api/admin/insights/leftout', { method: 'POST', body: { ids } }); cache = {}; paint(); }
  catch (e) { if (window.showToast) window.showToast(e.message || 'Could not save'); }
}
/* The Recitation page has always kept its own left-out teacher on this device.
   Until a list is saved here, that one is left out here as well. */
async function carryOld(d) {
  let old = ''; try { old = localStorage.getItem('tehfiz_admin_exclude') || ''; } catch (e) { /* */ }
  const ids = d.leftOut.teachers.map((x) => x.id);
  if (d.leftOut.chosen || !old || ids.includes(old)) return false;
  await ctx.api('/api/admin/insights/leftout', { method: 'POST', body: { ids: ids.concat(old) } });
  cache = {};
  return true;
}

/* ── people ─────────────────────────────────────────────────────────────── */

const TYPES = [['all', 'Everyone'], ['teacher', 'Teachers'], ['student', 'Students'], ['learner', 'Adult learners'], ['parent', 'Parents'], ['puzzles', 'Puzzles only']];
const FLAGS = [['active', 'Active'], ['quiet', 'Gone quiet'], ['never', 'Never started']];
const TYPE = { teacher: 'Teacher', student: 'Student', learner: 'Adult learner', parent: 'Parent', puzzles: 'Puzzles only' };
const USES = { lessons: 'lessons', grades: 'grades', times: 'lesson times', names: 'name sync', cal: 'calendar', checks: 'practice checks', app: 'connected app',
               opened: 'student app', practice: 'practice', map: 'map', scal: 'calendar', puzzles: 'Puzzles' };
const typeOf = (p) => p.types.map((t) => TYPE[t]).join(', ') + (p.kind === 'teacher' && p.status !== 'active' ? ' (' + p.status + ')' : '');
const nameOf = (p) => (p.kind === 'student' ? p.code : p.name || p.email);
function did(p) {
  const o = [];
  if (p.lessons) o.push(plural(p.lessons, 'lesson') + (p.kind === 'teacher' ? ' sent' : ''));
  if (p.kind === 'teacher' && p.students) o.push(plural(p.students, 'student'));
  if (p.practice) o.push(plural(p.practice, 'practice run'));
  if (p.rounds) o.push(plural(p.rounds, 'puzzle round'));
  if (p.children) o.push('follows ' + plural(p.children, 'child', 'children'));
  return o;
}
function uses(p) { const o = Object.keys(USES).filter((k) => p.uses[k]).map((k) => USES[k]); return [...new Set(o)].join(', '); }
function note(p) {
  if (p.never) return p.kind === 'teacher' ? (p.signed_in ? 'Never sent a lesson' : 'Never signed in') : 'Never signed in';
  if (p.quiet) return 'Gone quiet';
  return '';
}
function shown(people) {
  const q = P.q.trim().toLowerCase();
  return people.filter((p) => (P.type === 'all' || p.types.includes(P.type)) &&
    (!P.flag || p[P.flag]) &&
    (!q || [p.name, p.email, p.code, ...(p.teachers || []).map((t) => t.name)].some((x) => String(x || '').toLowerCase().includes(q))));
}
function whoCell(p, bare) {
  const sub = bare ? '' : p.kind === 'student' ? (p.teachers.length ? 'student of ' + p.teachers.map((t) => t.name).join(', ') : p.parents ? 'child of a parent account' : 'no teacher') : p.name ? p.email : '';
  return '<button class="tin-link" data-tin="person" data-k="' + p.kind + '" data-id="' + esc(p.id) + '">' + (p.kind === 'student' ? code(p.code) : esc(nameOf(p))) + '</button>' + (sub ? '<i>' + esc(sub) + '</i>' : '');
}
const slimPerson = (p) => ({ d: 'data-tin="person" data-k="' + p.kind + '" data-id="' + esc(p.id) + '"', t: p.kind === 'student' ? code(p.code) : esc(nameOf(p)), r: ago(p.last_active),
  s: [esc(typeOf(p)), note(p) || esc(did(p).join(', ')) || (p.kind === 'student' && p.teachers.length ? 'student of ' + esc(p.teachers.map((t) => t.name).join(', ')) : '')].filter(Boolean).join(' · ') });
function listHtml(people) {
  const rows = shown(people), part = rows.slice(0, P.show);
  return '<p class="tin-sub">' + plural(rows.length, 'person', 'people') + ', most recently active first. Students show by code: we never have their names.</p>' +
    (rows.length ? both(['Who', 'Type', 'Last active', 'L' + lastDays().slice(1), 'Uses'], part.map((p) => [whoCell(p), esc(typeOf(p)) + (p.left ? '<i>left out of Overview</i>' : ''), ago(p.last_active),
      esc(did(p).join(', ')) || '<span class="tin-dim">Nothing</span>', esc(uses(p)) + (note(p) ? '<i>' + note(p) + '</i>' : '') || '<span class="tin-dim">–</span>']), part.map(slimPerson), 'people')
      : '<p class="tin-none">Nobody matches.</p>') +
    (rows.length > part.length ? '<p>' + btn('more', 'Show ' + Math.min(100, rows.length - part.length) + ' more') + '</p>' : '');
}
function peopleHtml(d) {
  const n = (k) => d.people.filter((p) => k === 'all' || p.types.includes(k)).length;
  return '<div class="tin-filters"><input class="tin-in" type="search" data-tin-q placeholder="Search name, email or code" aria-label="Search name, email or code" value="' + esc(P.q) + '">' +
      '<span class="tin-seg" role="group" aria-label="Who">' + TYPES.map(([k, l]) => btn('type', l + ' <em>' + num(n(k)) + '</em>', P.type === k, ' data-v="' + k + '"')).join('') + '</span>' +
      '<span class="tin-seg" role="group" aria-label="Show only"><span class="tin-sub">Show only</span>' + FLAGS.map(([k, l]) => btn('flag', l, P.flag === k, ' data-v="' + k + '"')).join('') + '</span></div>' +
    '<section class="tin-card" id="tinList">' + listHtml(d.people) + '</section>';
}
function csv(people) {
  // A leading = + - @ would run as a formula in a spreadsheet.
  const cell = (v) => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const day = (ms) => (ms ? new Date(ms).toISOString().slice(0, 10) : '');
  const head = ['Name', 'Email', 'Student code', 'Type', 'Joined', 'Last active', 'Lessons', 'Lessons in all', 'Last lesson', 'Students', 'Practice runs', 'Puzzle rounds', 'Children', 'Teachers', 'Uses', 'Note'];
  const text = [head].concat(shown(people).map((p) => [p.name, p.email, p.code, typeOf(p), day(p.since), day(p.last_active), p.lessons, p.lessons_all, day(p.last_lesson_at),
    p.students, p.practice, p.rounds, p.children, (p.teachers || []).map((t) => t.name).join('; '), uses(p), note(p)])).map((r) => r.map(cell).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv' }));
  a.download = 'tehfiz-people-' + days + '-days-' + day(Date.now()) + '.csv';
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ── one person ─────────────────────────────────────────────────────────── */

const KIND = { where: ['Spot the Spot', '#2f6fb0'], flow: ['Catch the Flow', '#187a62'], twins: ['Twin Twisters', '#8a3d74'], ends: ['Seal the Deal', '#e0a526'], blitz: ['Blitz', '#c2452d'], arcade: ['Arcade', '#4a43a8'] };
const CASUAL = ['where', 'flow', 'twins', 'ends'], COMP = ['blitz', 'arcade'];
const kind = (k) => '<span class="tin-kind"><i style="background:' + KIND[k][1] + '"></i>' + KIND[k][0] + '</span>';
const line = (label, value, on) => '<div' + (on ? ' class="on"' : '') + '><span>' + label + '</span><span>' + value + '</span></div>';

function personHtml(d) {
  const p = d.person, U = p.uses, k = p.kind, own = k !== 'teacher';
  const child = (x) => [whoCell(x, true), num(x.lessons), ago(x.last_lesson_at), ago(x.opened_at), num(x.practice)];
  const h = Math.round((d.secs || 0) / 360) / 10;
  let tiles = tile('Last active', ago(p.last_active), 'joined ' + date(p.since)) , list = '', extra = '';
  if (k === 'teacher') {
    tiles += tile('Lessons sent', num(p.lessons), lastDays() + ', ' + num(p.lessons_all) + ' in all') +
      tile('Students', num(d.students.filter((s) => s.active).length), 'active, of ' + num(d.students.length) + ' on the list') +
      tile('Teaching time', (h < 10 ? h : num(h)) + ' h', lastDays());
    list = line('Own grades', U.grades ? num(d.graded) + ' of ' + plural(p.lessons, 'lesson') : 'None', U.grades) +
      line('Lesson times', d.timetables ? plural(d.timetables, 'student') : 'Not set', U.times) +
      line('Name sync', U.names ? 'On' : 'Off', U.names) + line('Calendar link', U.cal ? 'Read by a calendar app' : 'Not used', U.cal) +
      line('Practice checks', U.checks ? plural(d.checked, 'spot') + ' checked' : 'None', U.checks) + line('Connected app', U.app ? 'Used' : 'Not used', U.app);
    if (p.types.length > 1) list += line('Also', esc(p.types.slice(1).map((t) => TYPE[t]).join(', ')), true);
    if (d.students.length) extra += card('Their students', 'L' + lastDays().slice(1) + '. Lessons are the ones this teacher sent.',
      table(['Student', 'Lessons', 'Last lesson', 'Opened the app', 'Practice runs', 'Parents'], d.students.map((x) => (x.kind === 'student' ? child(x).concat(num(x.parents)) : [whoCell(x), num(x.lessons), ago(x.last_lesson_at), ago(x.last_active), num(x.practice), '–']))));
  } else {
    const rec = k === 'student' || p.record_id;
    if (rec) tiles += tile('Lessons', num(p.lessons), lastDays() + ', ' + num(p.lessons_all) + ' in all') +
      tile('Practice runs', num(p.practice), p.practice ? num(d.practice.secs / 60) + ' minutes on ' + plural(d.practice.days, 'day') : lastDays());
    if (k === 'account') tiles += tile('Puzzle rounds', num(p.rounds), lastDays());
    if (p.children) tiles += tile('Children', num(p.children), 'followed from this account');
    if (rec) list = line('Student app', U.opened ? 'Opened' : 'Not opened', U.opened) + line('Memorisation map', U.map ? 'Filled in' : 'Empty', U.map) +
      line('Practice by themselves', U.practice ? 'Yes' : 'No', U.practice) + line('Calendar link', U.scal ? 'Read by a calendar app' : 'Not used', U.scal);
    const ts = (k === 'student' ? p.teachers : d.teachers) || [];
    if (rec) list += line('Teacher', ts.length ? ts.map((t) => '<button class="tin-link" data-tin="person" data-k="teacher" data-id="' + esc(t.id) + '">' + esc(t.name) + '</button>').join(', ') : 'None', ts.length);
    if (k === 'student') list += line('Parents following', num(p.parents), p.parents);
  }
  if (d.puzzles && d.puzzles.length) extra += card('Puzzles', 'L' + lastDays().slice(1) + '. Finished rounds only. Scores are out of 25,000, except in Blitz and Arcade, which have no top score.',
    table(['Puzzle', 'Rounds', 'Finished', 'Best', 'Best, whole Quran', 'Last played'], d.puzzles.map((z) => [kind(z.kind), num(z.rounds), num(z.finished), z.best == null ? '–' : num(z.best), z.best_whole == null ? '–' : num(z.best_whole), ago(z.last)])));
  if (d.children && d.children.length) extra += card('Their children', 'L' + lastDays().slice(1) + '. By code: the names stay on the parent’s device.',
    table(['Child', 'Lessons', 'Last lesson', 'Opened by the child', 'Practice runs'], d.children.map(child)));
  const showLessons = k === 'teacher' || k === 'student' || p.record_id;
  return '<div class="tin-crumb"><button class="tin-link" data-tin="back">‹ People</button></div>' +
    '<div class="tin-who"><div><h2>' + (k === 'student' ? code(p.code) : esc(nameOf(p))) + '</h2><p class="tin-sub">' + [own && k !== 'student' || k === 'teacher' ? esc(p.email) : '', esc(typeOf(p)), note(p), p.left ? 'left out of Overview' : ''].filter(Boolean).join(' · ') + '</p></div>' +
    '<span class="tin-seg">' + (p.email ? '<a class="tin-btn" href="mailto:' + esc(encodeURIComponent(p.email).replace('%40', '@')) + '">Email</a>' : '') +
      (k === 'teacher' ? btn('manage', 'Manage account', undefined, ' data-q="' + esc(p.email) + '"') : '') +
      (k === 'student' || k === 'account' ? btn('managep', k === 'student' ? 'Manage student' : 'Manage account', undefined, ' data-k="' + k + '" data-id="' + esc(p.id) + '"') : '') +
      (k === 'student' ? btn('sessions', 'See lessons', undefined, ' data-id="' + esc(p.id) + '" data-c="' + esc(p.code) + '"') : '') + '</span></div>' +
    '<div class="tin-tiles">' + tiles + '</div>' +
    (showLessons || list ? '<div class="tin-row">' + (showLessons ? card('Lessons each week', 'Last 12 weeks', weekChart(d.lessons || [], 'lesson'), 'w3') : '') + (list ? card('What they use', 'L' + lastDays().slice(1), '<div class="tin-uses">' + list + '</div>', 'w2') : '') + '</div>' : '') + extra;
}

/* ── recitation ─────────────────────────────────────────────────────────── */

const KINDS = { hesitation: 'Hesitation', 'wrong-word': 'Wrong word', skipped: 'Skipped', 'added-word': 'Added word', 'word-order': 'Word order', harakaat: 'Wrong harakah', other: 'Typed by the teacher', custom: 'A type the teacher added' };
const HELP = [['c0', 'Fixed it alone'], ['c1', 'Asked to repeat'], ['c2', 'Given a hint'], ['c3', 'Taught again'], ['c4', 'Something the teacher typed']];
const FEW = 20;                        // pages recited before a juz is judged
const one = (x) => (Math.round(x * 10) / 10).toFixed(1);
const rate = (x) => (x && x.n ? x.m / x.n : null);
const rperiod = () => (R.days ? 'last ' + R.days + ' days' : 'all time');
const step = (r) => (r < 1.05 ? 0 : r < 1.45 ? 1 : r < 1.95 ? 2 : 3);
const surahName = (n) => (typeof SURAH_NAMES !== 'undefined' && SURAH_NAMES[n - 1]) || 'Surah ' + n;
/* The surahs on a page, from the app's own page table. */
function surahsOn(pg) {
  if (typeof PAGE_FIRST_VERSE_ABS === 'undefined' || typeof verseFromAbs !== 'function') return '';
  const a = verseFromAbs(PAGE_FIRST_VERSE_ABS[pg - 1]), b = verseFromAbs((pg < 604 ? PAGE_FIRST_VERSE_ABS[pg] : 6237) - 1);
  return !a || !b ? '' : a.surah === b.surah ? surahName(a.surah) : surahName(a.surah) + (b.surah - a.surah > 1 ? ' to ' : ' and ') + surahName(b.surah);
}
const inOf = (a, b) => { const n = Math.round(b / a); return !a ? 'never' : n <= 1 ? 'nearly every time' : '1 time in ' + n; };
const key = (items) => '<div class="tin-key">' + items.map(([c, l]) => '<span><i class="' + c + '"></i>' + l + '</span>').join('') + '</div>';

function lineChart(rows) {
  const n = weeks(rows), m = weeks(rows.map((x) => ({ day: x.day, n: x.m }))), v = n.map((x, i) => (x.n ? m[i].n / x.n : null));
  const at = v.map((x, i) => (x == null ? -1 : i)).filter((i) => i >= 0);
  if (at.length < 2) return '<p class="tin-none">Not enough weeks with lessons yet.</p>';
  const max = Math.max(...v.map((x) => x || 0)), top = [0.5, 1, 2, 3, 4, 6, 8, 10, 15, 20].find((t) => t >= max) || Math.ceil(max), W = 640, X = (i) => 52 + (i * (W - 84)) / 11, Y = (x) => 160 - (x / top) * 134;
  const lab = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  let s = '';
  [0, top / 2, top].forEach((g) => { s += '<line x1="40" x2="' + W + '" y1="' + Y(g) + '" y2="' + Y(g) + '"/><text x="32" y="' + (Y(g) + 4) + '" text-anchor="end">' + +g.toFixed(2) + '</text>'; });
  s += '<polyline points="' + at.map((i) => X(i).toFixed(1) + ',' + Y(v[i]).toFixed(1)).join(' ') + '"/>';
  at.forEach((i, k) => {
    const end = !k || k === at.length - 1;
    s += '<g class="tin-dot"><rect class="hit" x="' + (X(i) - 23) + '" y="14" width="46" height="150"/><circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v[i]).toFixed(1) + '" r="' + (end ? 5 : 4) + '"/><title>Week of ' + lab(n[i].at) + (i === 11 ? ' (so far)' : '') + ': ' + one(v[i]) + ' a page, ' + plural(n[i].n, 'page') + '</title></g>';
    if (end) s += '<text class="v" x="' + X(i) + '" y="' + (Y(v[i]) - 11) + '" text-anchor="middle">' + one(v[i]) + '</text>';
  });
  [0, 3, 6, 9, 11].forEach((i) => { s += '<text' + (i === 9 ? ' class="opt"' : '') + ' x="' + X(i) + '" y="184" text-anchor="middle">' + lab(n[i].at) + '</text>'; });
  return '<svg class="tin-chart line" viewBox="0 0 ' + W + ' 192" role="img" aria-label="Mistakes a page each week: ' + at.map((i) => one(v[i])).join(', ') + '">' + s + '</svg>';
}

function kindsOf(d) {
  const by = {};
  d.kinds.forEach((x) => { const k = KINDS[x.type] ? x.type : 'custom', o = by[k] || (by[k] = { k, n: 0, h: {} }); o.n += x.n; o.h[x.level] = (o.h[x.level] || 0) + x.n; });
  return Object.values(by).sort((a, b) => b.n - a.n);
}
/* A sentence or two about the numbers. Each needs enough pages behind it. */
function findings(d, kinds, avg) {
  const o = [], js = d.juz.filter((x) => x.n >= FEW).sort((a, b) => rate(b) - rate(a)), j = js[0];
  if (j && rate(j) >= avg * 1.25) o.push(['<button class="tin-link" data-tin="juz" data-v="' + j.j + '">Juz ' + j.j + '</button> is where students struggle most', one(rate(j)) + ' mistakes a page, against ' + one(avg) + ' across the Quran. ' + plural(j.n, 'page') + ' recited by ' + plural(j.students, 'student') + '.']);
  const was = rate(d.before);
  if (was && d.before.n >= 50 && d.total.n >= 50) {
    const c = (avg - was) / was;
    o.push([Math.abs(c) < 0.1 ? 'About as many mistakes as before' : c < 0 ? 'Mistakes are going down' : 'Mistakes are going up', one(avg) + ' a page in the ' + rperiod() + ', ' + one(was) + ' in the ' + R.days + ' days before.']);
  }
  const t = kinds.filter((x) => x.n >= 20 && x.k !== 'other' && x.k !== 'custom').map((x) => [x, (x.h.c3 || 0) / x.n]).sort((a, b) => b[1] - a[1]);
  if (t.length > 1 && t[0][1] > t[t.length - 1][1] * 1.3) { const a = t[0][0], b = t[t.length - 1][0]; o.push(['“' + KINDS[a.k] + '” needs the most help', 'It had to be taught again ' + inOf(a.h.c3, a.n) + '. “' + KINDS[b.k] + '”: ' + inOf(b.h.c3 || 0, b.n) + '.']); }
  const all = kinds.reduce((a, x) => a + x.n, 0), ty = kinds.find((x) => x.k === 'other');
  if (ty && ty.n >= 10 && ty.n / all >= 0.03) o.push([pct(ty.n, all) + ' of mistakes did not fit a type', 'The teacher typed what it was. <button class="tin-link" data-tin="rtab" data-v="options">See what they typed</button>.']);
  return o;
}
function stack(kinds) {
  const mx = Math.max(1, ...kinds.map((x) => x.n)), lv = HELP.filter(([k]) => kinds.some((x) => x.h[k]));
  return '<div class="tin-stack">' + kinds.map((x) => '<div><span>' + KINDS[x.k] + '</span><span class="b"><span style="width:' + ((x.n / mx) * 100).toFixed(1) + '%">' +
    lv.map(([k, l]) => (x.h[k] ? '<i class="r' + k[1] + '" style="flex-grow:' + x.h[k] + '" title="' + KINDS[x.k] + ', ' + l.toLowerCase() + ': ' + num(x.h[k]) + ' (' + pct(x.h[k], x.n) + ')"></i>' : '')).join('') +
    '</span></span><b>' + num(x.n) + '</b></div>').join('') + '</div>' + key(lv.map(([k, l]) => ['r' + k[1], l]));
}
function heat(d) {
  const by = {}; d.juz.forEach((x) => { by[x.j] = x; });
  let s = '';
  for (let j = 1; j <= 30; j++) {
    const x = by[j] || { n: 0, m: 0 }, ok = x.n >= FEW, r = rate(x);
    s += '<button data-tin="juz" data-v="' + j + '" class="' + (ok ? 'r' + step(r) : 'few') + '" title="Juz ' + j + ': ' + (ok ? one(r) + ' mistakes a page, ' : '') + plural(x.n, 'page') + ' recited" aria-label="Juz ' + j + ', ' + (ok ? one(r) + ' mistakes a page' : 'too few pages to judge') + '"><span>' + j + '</span><b>' + (ok ? one(r) : 'few') + '</b></button>';
  }
  return '<div class="tin-heat">' + s + '</div>' + key([['r0', 'Up to 1.0'], ['r1', '1.1 to 1.4'], ['r2', '1.5 to 1.9'], ['r3', '2 or more'], ['few', 'Fewer than ' + FEW + ' pages recited']]);
}
function shares(rows, label, ar) {
  const l = rows.filter((x) => x.of >= 50 && x.n / x.of >= 0.0005).map((x) => ({ l: label(x), v: x.n / x.of, x })).sort((a, b) => b.v - a.v).slice(0, 5), mx = l.length ? l[0].v : 1;
  const p = (v) => (v * 100 >= 9.95 ? Math.round(v * 100) : (v * 100).toFixed(1)) + '%';
  return l.length ? '<div class="tin-bars' + (ar ? ' ar' : '') + '">' + l.map((r) => '<div title="' + num(r.x.n) + ' of ' + num(r.x.of) + ' places"><span' + (ar ? ' lang="ar"' : '') + '>' + esc(r.l) + '</span><span class="b"><i style="width:' + ((r.v / mx) * 78).toFixed(1) + '%"></i><b>' + p(r.v) + '</b></span></div>').join('') + '</div>'
    : '<p class="tin-none">Not enough marked yet.</p>';
}
const rtabs = () => '<div class="tin-seg" role="group" aria-label="Page">' + [['mistakes', 'Mistakes'], ['options', 'Custom options']].map(([k, l]) => btn('rtab', l, R.tab === k, ' data-v="' + k + '"')).join('') + '</div>';

function recitationHtml(d) {
  const t = d.total, avg = rate(t), was = rate(d.before), kinds = kindsOf(d), all = kinds.reduce((a, x) => a + x.n, 0), taught = kinds.reduce((a, x) => a + (x.h.c3 || 0), 0);
  if (!t.n) return rtabs() + '<p class="tin-none">No pages recited in this period.</p>';
  const f = findings(d, kinds, avg), T = d.tajweed, prev = 'in the ' + R.days + ' days before';
  return rtabs() + '<div class="tin-tiles">' +
      tile('Pages recited', num(t.n), 'in ' + plural(t.lessons, 'lesson') + ', ' + plural(t.students, 'student')) +
      tile('Mistakes a page', one(avg), was != null ? one(was) + ' ' + prev : 'hifz mistakes only') +
      tile('Pages with no mistake', pct(t.clean, t.n), was != null ? pct(d.before.clean, d.before.n) + ' ' + prev : 'of all pages recited') +
      tile('Had to be taught again', all ? pct(taught, all) : '–', 'of ' + plural(all, 'mistake')) + '</div>' +
    '<div class="tin-row">' + card('What stands out', '', f.length ? '<ul class="tin-finds">' + f.map(([a, b]) => '<li><b>' + a + '</b><i>' + b + '</i></li>').join('') + '</ul>' : '<p class="tin-none">Nothing yet. This needs more lessons in the period.</p>', 'w2') +
      card('Mistakes a page, each week', 'Last 12 weeks. Lower is better.', lineChart(d.weeks), 'w3') + '</div>' +
    card('Where in the Quran', 'Mistakes a page in each juz. Choose a juz to see its pages.', heat(d)) +
    '<div class="tin-row">' + card('What goes wrong, and how much help it took', 'Hifz mistakes, ' + rperiod() + '.', all ? stack(kinds) : '<p class="tin-none">No mistakes in this period.</p>') +
      card('Hardest pages', 'Recited 5 times or more, by at least 3 students.', d.pages.length ? both(['Page', 'Surah', 'Mistakes a page', 'Recited', 'Students'],
        d.pages.map((p) => [num(p.page), esc(surahsOn(p.page)), '<b>' + one(rate(p)) + '</b>', plural(p.n, 'time'), num(p.students)]),
        d.pages.map((p) => ({ t: 'Page ' + p.page + ', ' + esc(surahsOn(p.page)), r: '<b>' + one(rate(p)) + '</b>', s: 'recited ' + plural(p.n, 'time') + ' by ' + plural(p.students, 'student') }))) : '<p class="tin-none">No page has been recited that often in this period.</p>') + '</div>' +
    card('Tajweed', T.lessons ? 'Out of the places a rule or letter came up. Only from the ' + plural(T.lessons, 'lesson') + ' where the teacher marked tajweed.' : '', T.lessons
      ? '<div class="tin-row"><div class="tin-half"><h4>Rules missed most</h4>' + shares(T.rows.filter((x) => x.kind === 'rule'), (x) => (typeof ruleLabel === 'function' ? ruleLabel(x.key) : x.key)) + '</div><div class="tin-half"><h4>Letters mispronounced most</h4>' + shares(T.rows.filter((x) => x.kind === 'letter'), (x) => x.key, true) + '</div></div>'
      : '<p class="tin-none">No tajweed was marked in this period.</p>') +
    '<p class="tin-sub">Leaves out the same teachers as Overview. A page counts once for each lesson it is recited in.</p>';
}
function juzHtml(d) {
  const t = d.total, by = {}; d.pages.forEach((p) => { by[p.page] = p; });
  const mx = Math.max(0.1, ...d.pages.map((p) => rate(p))), a = verseFromAbs(PAGE_FIRST_VERSE_ABS[d.from - 1]), last = verseFromAbs((d.to < 604 ? PAGE_FIRST_VERSE_ABS[d.to] : 6237) - 1);
  let rows = '';
  for (let p = d.from; p <= d.to; p++) {
    const x = by[p], r = rate(x);
    rows += '<div><b>' + p + '</b><span class="s">' + esc(surahsOn(p)) + '</span>' + (x ? '<span class="b"><i style="width:' + ((r / mx) * 82).toFixed(1) + '%"></i><b>' + one(r) + '</b></span><span class="n">' + plural(x.n, 'time') + ', ' + plural(x.students, 'student') + '</span>' : '<span class="n none">not recited</span>') + '</div>';
  }
  return '<div class="tin-crumb"><button class="tin-link" data-tin="rback">‹ Recitation</button></div>' +
    '<div class="tin-who"><div><h2>Juz ' + d.n + '</h2><p class="tin-sub">' + esc(a.surah === last.surah ? surahName(a.surah) : surahName(a.surah) + ' to ' + surahName(last.surah)) + ', pages ' + d.from + ' to ' + d.to + '</p></div>' +
      '<span class="tin-seg">' + (d.n > 1 ? btn('juz', '‹ Juz ' + (d.n - 1), undefined, ' data-v="' + (d.n - 1) + '"') : '') + (d.n < 30 ? btn('juz', 'Juz ' + (d.n + 1) + ' ›', undefined, ' data-v="' + (d.n + 1) + '"') : '') + '</span></div>' +
    '<div class="tin-tiles">' + tile('Pages recited', num(t.n), 'by ' + plural(t.students, 'student')) + tile('Mistakes a page', t.n ? one(rate(t)) : '–', d.whole.n ? one(rate(d.whole)) + ' across the Quran' : '') +
      tile('Pages with no mistake', pct(t.clean, t.n), pct(d.whole.clean, d.whole.n) + ' across the Quran') + '</div>' +
    card('Every page in this juz', 'Mistakes a page, ' + rperiod() + '. A page recited only a few times says little.', '<div class="tin-pages">' + rows + '</div>');
}

/* What teachers typed and what they changed: to judge the built-in options by. */
const also = (g) => (g.also.length ? '<i>also written ' + g.also.map((x) => '“' + esc(x) + '”').join(', ') + '</i>' : '');
const like = (g) => (g.like ? 'Close to “' + g.like + '”' : '');
function typedCard(title, sub, t, none) {
  const many = t.list.filter((g) => g.n > 1), once = t.list.filter((g) => g.n === 1);
  const tbl = (l) => both(['What they typed', 'Times', 'Lessons', 'Teachers', 'Already an option?'], l.map((g) => [esc(g.label) + also(g), num(g.n), num(g.lessons), num(g.teachers), like(g) || '<span class="tin-dim">No</span>']),
    l.map((g) => ({ t: esc(g.label), r: plural(g.n, 'time'), s: [plural(g.lessons, 'lesson') + ', ' + plural(g.teachers, 'teacher'), like(g)].filter(Boolean).join(' · ') + also(g) })), 'typed');
  return card(title, sub, t.n ? (many.length ? tbl(many) : '<p class="tin-none">No wording was used more than once.</p>') +
    (once.length ? '<details class="tin-more"><summary>Typed only once (' + num(once.length) + ')</summary><p class="tin-sub">Used a single time, so it may be about one student rather than a missing option.</p>' + tbl(once) + '</details>' : '') +
    (t.hidden ? '<p class="tin-sub">' + plural(t.hidden, 'more entry', 'more entries') + ' not shown: too long for a name, or holding an email, a link or a phone number.</p>' : '') : '<p class="tin-none">' + none + '</p>');
}
function optionsHtml(d, unfit) {
  const T = d.teachers, all = unfit.all;
  const old = d.unread && !R.said ? '<section class="tin-card tin-note"><p><b>Lessons sent before this page existed have not been read yet</b> (' + plural(d.unread, 'teacher') + '). Reading them changes nothing in the lessons and is safe to repeat.</p><div>' + (R.busy ? '<p>' + esc(R.busy) + '</p>' : btn('readold', 'Read earlier lessons')) + '</div></section>'
    : R.said ? '<section class="tin-card tin-note"><p>' + esc(R.said) + '</p></section>' : '';
  return rtabs() + old + '<div class="tin-tiles">' +
      tile('Mistake types typed', num(d.type.n), all ? pct(d.type.n, all) + ' of hifz mistakes' : rperiod()) + tile('Interventions typed', num(d.help.n), all ? pct(d.help.n, all) + ' of hifz mistakes' : rperiod()) +
      tile('Changed their types', num(d.changed), 'of ' + plural(T, 'teacher') + ' active in the last 6 months') + '</div>' +
    '<h2>Typed during a lesson</h2><p class="tin-sub tin-lead">When nothing in the list fits, a teacher picks “Other” and types it. Something typed often, by several teachers, may deserve to be an option. ' + (R.days ? 'L' + rperiod().slice(1) : 'All time') + '. We never show who typed it or for which student.</p>' +
    typedCard('Mistake types', '', d.type, 'Nobody typed a mistake type in this period.') + typedCard('Interventions', 'The built-in ones are None, Repeat, Hint and Taught.', d.help, 'Nobody typed an intervention in this period.') +
    '<h2>Changed defaults</h2><p class="tin-sub tin-lead">The list of types each teacher keeps in their settings, as it is now. Out of ' + plural(T, 'teacher') + ' who sent a lesson in the last 6 months.</p>' +
    '<div class="tin-row">' + card('Built-in types switched off', 'If many teachers switch one off, it may not earn its place.', d.off.length ? '<div class="tin-bars">' + d.off.map((x) => '<div><span>' + esc(x.label) + '</span><span class="b"><i style="width:' + ((x.teachers / Math.max(1, T)) * 70).toFixed(1) + '%"></i><b>' + num(x.teachers) + '</b><em>' + pct(x.teachers, T) + '</em></span></div>').join('') + '</div>' : '<p class="tin-none">Nobody has switched one off.</p>') +
      card('Other changes', '', '<div class="tin-uses">' + line('Changed the order of the types', plural(d.order, 'teacher'), d.order) + line('Renamed a built-in type', 'Not possible in the app') + line('Changed the interventions', 'Not possible in the app') + '</div>') + '</div>' +
    card('Types teachers added', 'A name of their own, beside the built-in types.', d.own.length ? both(['Type', 'Teachers', 'Switched on', 'Used, ' + rperiod(), 'For', 'Already an option?'],
        d.own.map((g) => [esc(g.label) + also(g), num(g.teachers), num(g.on), plural(g.used, 'time'), g.tajweed ? 'Tajweed' : 'Hifz', like(g) || '<span class="tin-dim">No</span>']),
        d.own.map((g) => ({ t: esc(g.label), r: plural(g.teachers, 'teacher'), s: ['used ' + plural(g.used, 'time'), g.tajweed ? 'Tajweed' : 'Hifz', like(g)].filter(Boolean).join(' · ') + also(g) }))) : '<p class="tin-none">Nobody has added one.</p>') +
    '<p class="tin-sub">Before teacher app v4_488, a built-in type that was switched off came back by itself the next time the app opened. So “switched off” starts low and fills up from now on.</p>';
}
async function readOld() {
  if (R.busy) return;
  let after = '', n = 0, bad = 0;
  const say = (t) => { R.busy = t; if (view === 'recitation' && R.tab === 'options') paint(); };
  try {
    do {
      say('Reading… ' + plural(n, 'lesson') + ' done. Keep this page open.');
      const r = await ctx.api('/api/admin/backfill-stats', { method: 'POST', body: { after, limit: 20, only: 'custom' } });
      n += r.scanned || 0; bad += (r.failures || []).length; after = r.cursor;
    } while (after);
    R.said = 'Read ' + plural(n, 'lesson') + '.' + (bad ? ' ' + plural(bad, 'lesson') + ' could not be read.' : '');
  } catch (e) { if (window.showToast) window.showToast('Stopped after ' + plural(n, 'lesson') + '. Press it again to go on.'); }
  cache = {}; say('');
}
async function recitation() {
  const q = { days: R.days };
  if (R.juz) return juzHtml(await get('juz', { days: R.days, n: R.juz }));
  const d = await get('recitation', q);
  return R.tab === 'options' ? optionsHtml(await get('options', q), { all: d.kinds.reduce((a, x) => a + x.n, 0) }) : recitationHtml(d);
}

/* ── puzzles ────────────────────────────────────────────────────────────── */

const APP = { puzzles: 'Puzzles page', viewer: 'Student app', teacher: 'Teacher app' };
/* in3: the time by which a share of the answers were in, read off the counts per band of seconds
   (even spread within a band). hist has one band more than edges: everything longer. */
function within(hist, edges, share) {
  const all = hist.reduce((a, b) => a + b, 0); if (!all) return '–';
  let left = all * share;
  for (let i = 0; i < edges.length; i++) {
    if (left <= hist[i]) { const lo = i ? edges[i - 1] : 0; return secs(lo + ((edges[i] - lo) * left) / hist[i]); }
    left -= hist[i];
  }
  return 'over ' + secs(edges[edges.length - 1]);
}
const secs = (s) => (s < 9.95 ? s.toFixed(1) + ' s' : s < 100 ? Math.round(s) + ' s' : (s / 60).toFixed(1).replace('.0', '') + ' min');
function timesHtml(t) {
  if (!t) return '<p class="tin-none">Needs migration 0031 applied to the database.</p>';
  const rows = [['where', 'page', 'by page'], ['where', 'ayah', 'surah and ayah'], ['flow', ''], ['twins', ''], ['ends', '']].concat(COMP.flatMap((m) => CASUAL.map((k) => [k, m, 'in ' + KIND[m][0]])))
    .map(([k, m, what]) => ({ k, what, x: t.rows.find((r) => r.kind === k && r.mode === m) })).filter((r) => r.x);
  if (!rows.length) return '<p class="tin-none">No answer times in this period yet.</p>';
  return table(['Puzzle', 'Answers', 'Half within', '8 in 10 within', '9 in 10 within', 'Right answers: half within'], rows.map(({ k, what, x }) => {
    const h = x.r.map((n, i) => n + x.w[i]);
    return [kind(k) + (what ? '<i>' + what + '</i>' : ''), num(h.reduce((a, b) => a + b, 0))].concat([0.5, 0.8, 0.9].map((s) => within(h, t.edges, s)), within(x.r, t.edges, 0.5));
  }));
}
/* in4: the leaderboard. board: the server's answer, or {err}. It has its own call, so the rest shows without it. */
let board = null;
function boardHtml() {
  if (!board) return card('Leaderboard', '', '<p class="tin-none">Loading…</p>');
  if (board.err) return card('Leaderboard', '', '<p class="tin-none">' + esc(board.err) + '</p>');
  const p = board.players, h = board.held;
  return card('Leaderboard', 'Everyone listed, with their best of all time. Students are under a made-up name. “Take off” hides a player from the public list until you put them back.', p.length
    ? table(['Shown as', 'Blitz', 'Arcade', 'Last best', ''], p.map((x) => [esc(x.name || x.alias) + '<i>' + (x.student ? 'student' : 'Google account') + (x.hidden_at ? ', taken off' : '') + '</i>', x.blitz == null ? '–' : num(x.blitz), x.arcade == null ? '–' : num(x.arcade), ago(x.last),
        btn('boardhide', x.hidden_at ? 'Put back' : 'Take off', undefined, ' data-id="' + esc(x.id) + '" data-v="' + (x.hidden_at ? '' : '1') + '"')]))
    : '<p class="tin-none">Nobody is listed yet.</p>') +
    (h.length ? card('Held back', 'Rounds answered faster than anyone reads. They are not on the leaderboard unless you let them through.', table(['Shown as', 'Mode', 'Score', 'Right', 'Played', ''], h.map((x) => [esc(x.alias), KIND[x.mode][0], num(x.score), num(x.right_n), ago(x.at),
        btn('boardpass', 'Let through', undefined, ' data-id="' + esc(x.ticket) + '"')]))) : '');
}
async function loadBoard(send) {
  try { board = await ctx.api('/api/admin/insights/compete', send ? { method: 'POST', body: send } : undefined); }
  catch (e) { board = { err: e.network ? ctx.netMsg : e.message }; }
  const b = document.getElementById('tinBoard'); if (b) b.innerHTML = boardHtml();
}
function puzzlesHtml(d) {
  const sum = (f, v) => d.totals.filter(f || (() => true)).reduce((a, x) => a + x[v || 'rounds'], 0);
  const all = sum(), fin = sum((x) => x.finished), whole = sum((x) => x.whole);
  if (!d.since) return '<p class="tin-none">No rounds yet. Counting starts from the day this went live; rounds played before that stayed on people’s own devices.</p>';
  const back = d.players.filter((p) => p.days > 1).length;
  return '<div class="tin-tiles">' + tile('Rounds played', num(all), lastDays()) + tile('Finished', pct(fin, all), 'the rest were left part-way') +
      tile('Signed-in players', num(d.players.length), num(back) + ' played on 2 or more days') + tile('Whole-Quran rounds', num(whole), pct(whole, all) + ' of all rounds') + '</div>' +
    '<div class="tin-row">' + card('Rounds each week', 'Counted since ' + date(Date.parse(d.since + 'T12:00:00')), weekChart(d.byDay, 'round'), 'w3') +
      card('Where they play', 'Rounds, ' + lastDays(), bars(Object.keys(APP).map((a) => [APP[a], sum((x) => x.app === a)]), 'round'), 'w2') + '</div>' +
    card('The four puzzles', 'Scores are out of 25,000, from finished rounds. A low average means a harder puzzle.', table(['Puzzle', 'Rounds', 'Finished', 'Average score', 'Perfect rounds', 'Whole Quran'], CASUAL.map((k) => {
      const is = (x) => x.kind === k, f = (x) => is(x) && x.finished, n = sum(is), nf = sum(f);
      return [kind(k), num(n), pct(nf, n), nf ? num(sum(f, 'score') / nf) : '–', num(sum(is, 'perfect')), num(sum((x) => is(x) && x.whole))];
    }))) +
    card('Blitz and Arcade', 'All four puzzles mixed, whole Quran. There is no top score.', table(['Mode', 'Rounds', 'Finished', 'Average score'], COMP.map((k) => {
      const is = (x) => x.kind === k, f = (x) => is(x) && x.finished, n = sum(is), nf = sum(f);
      return [kind(k), num(n), pct(nf, n), nf ? num(sum(f, 'score') / nf) : '–'];
    }))) + '<div id="tinBoard">' + boardHtml() + '</div>' +
    card('How long answers take', 'From the question showing to the answer, without loading or time away from the page. In Spot the Spot, right means close: 4,000 points or more, and in Blitz and Arcade within 13 pages.', timesHtml(d.times)) +
    card('Signed-in players', 'Adults signed in with Google. Guests and students on a code are only in the totals above.', d.players.length
      ? table(['Player', 'Rounds', 'Days played', 'Best, whole Quran', 'Plays most', 'Last played'], d.players.map((p) => ['<button class="tin-link" data-tin="person" data-k="' + (p.teacher_id ? 'teacher' : 'account') + '" data-id="' + esc(p.teacher_id || p.id) + '">' + esc(p.name || p.email) + '</button>' + (p.name ? '<i>' + esc(p.email) + '</i>' : ''),
          num(p.rounds), num(p.days), p.best_whole == null ? '–' : num(p.best_whole), p.favourite ? KIND[p.favourite][0] : '–', ago(p.last)]))
      : '<p class="tin-none">None in this period.</p>');
}

/* ── drawing ────────────────────────────────────────────────────────────── */

async function paint() {
  const my = ++seq, h = host, v = view, person = v === 'people' ? P.open : null;
  const here = () => my === seq && h.isConnected;
  const wait = setTimeout(() => { if (here()) h.innerHTML = '<div class="tin"><p class="tin-none">Loading…</p></div>'; }, 150);
  try {
    let html;
    if (v === 'overview') {
      let d = await get('overview');
      if (await carryOld(d)) d = await get('overview');
      html = overviewHtml(d);
    } else if (v === 'recitation') html = await recitation();
    else if (v === 'puzzles') html = puzzlesHtml(await get('puzzles'));
    else if (person) html = personHtml(await get('person', { kind: person.kind, id: person.id }));
    else html = peopleHtml(await get('people'));
    clearTimeout(wait);
    if (here()) { h.innerHTML = '<div class="tin">' + html + '</div>'; if (v === 'puzzles') loadBoard(); }
  } catch (err) { clearTimeout(wait); if (here()) fail(err); }
}
function render(v, h, c) { style(); view = v; host = h; ctx = c; return paint(); }
const actions = (v) => v === 'recitation' ? '<span class="tin-seg" role="group" aria-label="Period">' + [[30, '30 days'], [90, '90 days'], [0, 'All time']].map(([k, l]) => btn('rdays', l, k === R.days, ' data-v="' + k + '"')).join('') + '</span>' : daysSeg() + (v === 'people' && !P.open ? btn('csv', '⬇ Export CSV') : '');
function redoActions() { const a = document.getElementById('tadActs'); if (a) a.innerHTML = actions(view); }
/* Another page in the same section starts at its top, whichever box scrolls. */
function toTop() { for (let x = host && (host.querySelector('.tin') || host); x; x = x.parentElement) x.scrollTop = 0; }
function openPerson(p) {
  if (!p) { P.open = null; toTop(); view = 'people'; redoActions(); return paint(); }
  const move = view !== 'people';
  P.open = p; toTop();
  if (move) return ctx.go('people');   // from Puzzles: the section changes, then the person opens
  redoActions(); return paint();
}

document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-tin]');
  if (!t || !host) return;
  const a = t.dataset.tin, v = t.dataset.v;
  if (a === 'days') { days = +v; redoActions(); return paint(); }
  if (a === 'rdays') { R.days = +v; redoActions(); return paint(); }
  if (a === 'rtab') { R.tab = v; toTop(); return paint(); }
  if (a === 'juz') { R.juz = +v; toTop(); return paint(); }
  if (a === 'rback') { R.juz = null; toTop(); return paint(); }
  if (a === 'readold') return readOld();
  if (a === 'look') {
    if (v === 'waiting') return ctx.go('teachers', { filter: 'pending' });
    P = { type: v === 'unopened' ? 'student' : 'teacher', flag: v === 'unopened' ? 'never' : v, q: '', show: 60, open: null };
    return ctx.go('people');
  }
  if (a === 'outdel') return setOut((await get('overview')).leftOut.teachers.map((x) => x.id).filter((x) => x !== t.dataset.id));
  if (a === 'type') { P.type = v; P.show = 60; return paint(); }
  if (a === 'flag') { P.flag = P.flag === v ? '' : v; P.show = 60; return paint(); }
  if (a === 'more') { P.show += 100; return paint(); }
  if (a === 'person') return openPerson({ kind: t.dataset.k, id: t.dataset.id });
  if (a === 'back') return openPerson(null);
  if (a === 'csv') return csv((await get('people')).people);
  if (a === 'manage') return ctx.go('teachers', { filter: 'all', query: t.dataset.q });
  if (a === 'managep') return ctx.go(t.dataset.k === 'student' ? 'students' : 'accounts', { id: t.dataset.id });
  if (a === 'boardhide') { t.disabled = true; return loadBoard({ id: t.dataset.id, hide: !!v }); }
  if (a === 'boardpass') { t.disabled = true; return loadBoard({ ticket: t.dataset.id }); }
  if (a === 'sessions') return ctx.sessions(t.dataset.id, t.dataset.c);
});
document.addEventListener('input', async (e) => {
  if (!e.target.matches || !e.target.matches('[data-tin-q]')) return;
  P.q = e.target.value; P.show = 60;
  const d = await get('people'), l = document.getElementById('tinList');   // only the list: the box keeps its caret
  if (l) l.innerHTML = listHtml(d.people);
});
document.addEventListener('change', async (e) => {
  if (!e.target.matches || !e.target.matches('[data-tin-out]') || !e.target.value) return;
  const add = e.target.value;
  setOut((await get('overview')).leftOut.teachers.map((x) => x.id).concat(add));
});

function style() {
  if (document.getElementById('tinCss')) return;
  const st = document.createElement('style'); st.id = 'tinCss';
  st.textContent = `
.tin{--tin-bar:#3a5585;--tin-line:color-mix(in srgb,var(--ink) 13%,transparent);overflow-y:auto;flex:1;min-height:0;display:flex;flex-direction:column;gap:14px;font:14px/1.45 var(--ui-font);color:var(--ink);padding:2px 2px 24px;}
:root[data-tz-mode="dark"] .tin{--tin-bar:#86a5dc;}
.tin>*{flex:none;}
.tin h2{margin:0;font-size:19px;font-weight:600;overflow-wrap:anywhere;} .tin h3{margin:0;font-size:15px;font-weight:600;}
.tin p{margin:0;} .tin i{font-style:normal;}
.tin-sub,.tin-tile i,.tin-t i{color:var(--ink3);font-size:13px;} .tin-dim{color:var(--ink3);}
.tin-none{color:var(--ink3);padding:14px 0;}
.tin-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;}
.tin-tile{background:var(--parchment2);border-radius:10px;padding:13px 15px;display:flex;flex-direction:column;gap:3px;min-width:0;}
.tin-tile>span{font-size:13px;color:var(--ink2);} .tin-tile b{font-size:27px;font-weight:600;line-height:1.2;}
.tin-spark{width:122px;height:34px;} .tin-spark polyline{fill:none;stroke:var(--ink3);stroke-width:2;stroke-linejoin:round;stroke-linecap:round;}
.tin-spark circle{fill:var(--tin-bar);stroke:var(--parchment2);stroke-width:2;}
.tin-row{display:flex;flex-wrap:wrap;gap:14px;} .tin-row .tin-card{flex:1 1 320px;} .tin-row .w3{flex:3 1 420px;} .tin-row .w2{flex:2 1 280px;}
.tin-card{background:var(--parchment2);border-radius:10px;padding:14px 16px;display:flex;flex-direction:column;gap:10px;min-width:0;box-sizing:border-box;}
.tin-card h3+.tin-sub{margin-top:-8px;}
.tin-chart{width:100%;height:auto;display:block;margin:auto 0;overflow:visible;} .tin-chart line{stroke:var(--tin-line);} .tin-chart text{font-size:12px;fill:var(--ink3);font-family:var(--ui-font);}
.tin-chart text.v{font-size:13px;font-weight:600;fill:var(--ink);} .tin-chart path{fill:var(--tin-bar);} .tin-chart .hit{fill:transparent;} .tin-col:hover .hit{fill:var(--tin-line);}
.tin-bars{display:flex;flex-direction:column;gap:10px;} .tin-bars>div{display:grid;grid-template-columns:minmax(0,11fr) minmax(0,13fr);gap:12px;align-items:center;}
.tin-bars .b{display:flex;align-items:center;gap:8px;} .tin-bars .b i{height:14px;background:var(--tin-bar);border-radius:0 4px 4px 0;} .tin-bars b{font-weight:500;}
.tin-look{display:flex;flex-direction:column;} .tin-look button{display:flex;gap:12px;align-items:baseline;text-align:left;background:none;border:0;border-bottom:1px solid var(--tin-line);padding:10px 0;color:inherit;font:inherit;cursor:pointer;}
.tin-look button:last-child{border-bottom:0;} .tin-look b{font-size:19px;font-weight:600;min-width:34px;} .tin-look u{font-weight:500;text-underline-offset:3px;} .tin-look i{display:block;font-size:13px;color:var(--ink3);}
.tin-seg{display:inline-flex;flex-wrap:wrap;gap:6px;align-items:center;}
.tin-btn{display:inline-flex;align-items:center;gap:5px;box-sizing:border-box;min-height:36px;padding:0 12px;border-radius:8px;border:1px solid var(--border2);background:var(--parchment);color:var(--ink2);font:13px var(--ui-font);cursor:pointer;text-decoration:none;}
.tin-btn:hover{background:var(--parchment3);} .tin-btn.on{background:var(--ink);border-color:var(--ink);color:var(--parchment);} .tin-btn em{font-style:normal;opacity:.75;}
.tin-in{box-sizing:border-box;min-height:38px;border:1px solid var(--border2);border-radius:8px;background:var(--parchment);color:var(--ink);padding:0 10px;font:14px var(--ui-font);max-width:100%;}
.tin-filters{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;} .tin-filters .tin-in{flex:1 1 230px;}
.tin-link{background:none;border:0;padding:0;font:inherit;font-weight:500;color:inherit;text-align:left;text-decoration:underline;text-decoration-color:var(--ink3);text-underline-offset:3px;cursor:pointer;overflow-wrap:anywhere;}
.tin-code{font-family:'IBM Plex Mono',monospace;font-size:.95em;}
.tin-t{border-collapse:collapse;width:100%;font-size:13.5px;} .tin-t th,.tin-t td{text-align:left;vertical-align:top;padding:9px 12px 9px 0;border-bottom:1px solid var(--tin-line);font-weight:400;}
.tin-t thead th{font-size:12.5px;font-weight:600;color:var(--ink3);} .tin-t tbody tr:last-child>*{border-bottom:0;} .tin-t i{display:block;overflow-wrap:anywhere;} .tin-t.people td:nth-child(3){white-space:nowrap;}
.tin-kind{display:inline-flex;gap:8px;align-items:center;} .tin-t .tin-kind i{width:12px;height:12px;border-radius:3px;flex:none;}
.tin-chips{display:flex;flex-wrap:wrap;gap:8px;align-items:center;} .tin-out{display:inline-flex;align-items:center;background:var(--parchment);border:1px solid var(--border2);border-radius:999px;padding-left:12px;font-size:13px;overflow-wrap:anywhere;}
.tin-out button{background:none;border:0;color:var(--ink3);min-width:36px;min-height:36px;cursor:pointer;font-size:13px;}
.tin-who{display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:flex-end;}
.tin-uses>div{display:flex;gap:12px;padding:7px 0;border-bottom:1px solid var(--tin-line);color:var(--ink3);} .tin-uses>div:last-child{border-bottom:0;} .tin-uses>div>span:first-child{flex:1;color:var(--ink);} .tin-uses>div>span:last-child{text-align:right;} .tin-uses .on{color:var(--ink);font-weight:500;} .tin-uses .on>span:first-child{font-weight:400;}
.tin button:focus-visible,.tin-btn:focus-visible,.tin-in:focus-visible{outline:2px solid var(--tin-bar,#3a5585);outline-offset:2px;}
.tin h4{margin:0 0 9px;font-size:13.5px;font-weight:600;} .tin-half{flex:1 1 300px;min-width:0;} .tin-lead{margin-top:-8px!important;max-width:78ch;}
.tin{--r0:#c9d5e9;--r1:#94abd2;--r2:#5b79b0;--r3:#2b4272;--r4:#b3b6ba;--rlo:#17191c;--rhi:#fff;} :root[data-tz-mode="dark"] .tin{--r0:#33435f;--r1:#4d6794;--r2:#86a5dc;--r3:#cfdcf3;--r4:#6b7078;--rlo:#f1f2f3;--rhi:#17191c;}
.tin .r0{background:var(--r0);color:var(--rlo);} .tin .r1{background:var(--r1);color:var(--rlo);} .tin .r2{background:var(--r2);color:var(--rhi);} .tin .r3{background:var(--r3);color:var(--rhi);} .tin .r4{background:var(--r4);}
.tin-heat{display:grid;grid-template-columns:repeat(15,minmax(0,1fr));gap:4px;} .tin-heat button{box-sizing:border-box;min-height:52px;border:1px solid transparent;border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0;font:12px/1.25 var(--ui-font);cursor:pointer;}
.tin-heat b{font-size:14.5px;font-weight:600;} .tin-heat button:hover{outline:2px solid var(--ink);outline-offset:1px;} .tin .few{background:transparent;border:1px dashed var(--ink3);color:var(--ink3);} .tin-heat .few b{font-size:12px;font-weight:400;}
.tin-key{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13px;color:var(--ink2);} .tin-key span{display:inline-flex;align-items:center;gap:6px;} .tin-key i{width:12px;height:12px;border-radius:3px;box-sizing:border-box;flex:none;}
.tin-chart polyline{fill:none;stroke:var(--tin-bar);stroke-width:2;stroke-linejoin:round;} .tin-chart circle{fill:var(--tin-bar);stroke:var(--parchment2);stroke-width:2;} .tin-dot:hover circle{stroke:var(--ink);}
.tin-finds{list-style:none;margin:0;padding:0;} .tin-finds li{padding:10px 0;border-bottom:1px solid var(--tin-line);} .tin-finds li:first-child{padding-top:0;} .tin-finds li:last-child{border:0;} .tin-finds b{font-weight:600;} .tin-finds b .tin-link{font-weight:600;} .tin-finds i{display:block;color:var(--ink3);font-size:13.5px;}
.tin-stack{display:flex;flex-direction:column;gap:11px;} .tin-stack>div{display:grid;grid-template-columns:148px minmax(0,1fr) 48px;gap:4px 12px;align-items:center;} .tin-stack>div>b{text-align:right;font-weight:500;}
.tin-stack .b>span{display:flex;gap:2px;height:16px;} .tin-stack .b i{flex:1 1 0;min-width:2px;} .tin-stack .b i:last-child{border-radius:0 4px 4px 0;}
.tin-bars em{font-style:normal;color:var(--ink3);font-size:13px;} .tin-bars.ar>div{grid-template-columns:36px minmax(0,1fr);} .tin-bars.ar [lang]{font-size:20px;line-height:1.2;text-align:center;}
.tin-pages>div{display:grid;grid-template-columns:34px minmax(0,210px) minmax(0,1fr) 150px;gap:12px;align-items:center;padding:5px 0;font-size:13.5px;} .tin-pages .b{display:flex;align-items:center;gap:8px;} .tin-pages .b i{height:14px;background:var(--tin-bar);border-radius:0 4px 4px 0;} .tin-pages b{font-weight:600;} .tin-pages .n{color:var(--ink3);font-size:13px;} .tin-pages .none{grid-column:3/-1;}
.tin-note{flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between;background:color-mix(in srgb,var(--amber) 16%,var(--parchment));} .tin-note p{flex:1 1 300px;}
.tin-more summary{cursor:pointer;font-weight:500;min-height:32px;display:flex;align-items:center;gap:6px;} .tin-more summary::before{content:'›';display:inline-block;width:12px;font-size:17px;line-height:1;} .tin-more[open] summary::before{transform:rotate(90deg);}
.tin-t.typed th:first-child{width:40%;} .tin-crumb .tin-link,.tin-finds .tin-link{min-height:28px;}
.tin-slim{display:none;}
.tin-slim>*{display:block;width:100%;box-sizing:border-box;text-align:left;background:none;border:0;border-bottom:1px solid var(--tin-line);padding:10px 0;color:inherit;font:inherit;} .tin-slim>button{cursor:pointer;min-height:52px;} .tin-slim>:last-child{border-bottom:0;}
.tin-slim .a{display:flex;gap:12px;justify-content:space-between;align-items:baseline;} .tin-slim .a>b{font-weight:500;min-width:0;overflow-wrap:anywhere;} .tin-slim .a>span{flex:none;color:var(--ink2);font-size:13px;} .tin-slim .a>span b{font-size:15px;font-weight:600;color:var(--ink);} .tin-slim i{display:block;color:var(--ink3);font-size:13px;overflow-wrap:anywhere;}
@media(max-width:980px){.tin-wide{display:none;} .tin-slim{display:block;}}
@media(max-width:760px){
  .tin-chart text,.tin-chart text.v{font-size:20px;} .tin-chart .opt{display:none;} .tin-chart.line circle{r:7px;} .tin-chart.line polyline{stroke-width:3;}
  .tin-link{min-height:36px;} .tin-in{font-size:16px;min-height:44px;} .tin-look button,.tin-more summary{min-height:44px;}
  .tin-heat{grid-template-columns:repeat(6,minmax(0,1fr));} .tin-stack>div{grid-template-columns:minmax(0,1fr) auto;} .tin-stack .b{grid-row:2;grid-column:1/-1;}
  .tin-pages>div{grid-template-columns:34px minmax(0,1fr) auto;gap:2px 10px;padding:8px 0;border-bottom:1px solid var(--tin-line);} .tin-pages .b{grid-row:2;grid-column:2/-1;} .tin-pages .n,.tin-pages .none{grid-column:3;}
  .tin-tiles{grid-template-columns:repeat(2,minmax(0,1fr));} .tin-btn{min-height:40px;}
  .tin-t,.tin-t tbody,.tin-t tr,.tin-t tbody th,.tin-t td{display:block;} .tin-t thead{display:none;}
  .tin-t tr{border-bottom:1px solid var(--tin-line);padding:9px 0;} .tin-t tbody tr:last-child{border-bottom:0;} .tin-t tbody th,.tin-t td{border:0;padding:2px 0;}
  .tin-t td{display:grid;grid-template-columns:118px minmax(0,1fr);} .tin-t td::before{content:attr(data-l);color:var(--ink3);} .tin-t td i{grid-column:2;}
}`;
  document.head.appendChild(st);
}

window.TehfizInsights = { version: VERSION, render, actions,
  open: (kind, id) => { P.open = { kind, id }; },
  reset: () => { cache = {}; },
  leave: () => { R.tab = 'mistakes'; R.juz = null; P = { type: 'all', flag: '', q: '', show: 60, open: null }; } };
})();
