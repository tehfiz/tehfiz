/* ═══════════════════════════════════════════════════════════════════════════
   manage.js — TehfizManage — mg2 (25 Dec 2026)
   Loaded by the teacher app, from /app/teacher/manage.js?v=mg2.

   Admin → Parents and learners, Students, Teacher requests (Emad, 23 Dec).
   Draws from /api/admin/manage/… (API src/manage.js, migration 0029),
   /api/admin/students/… and /api/admin/requests, which only the owner can use.

     TehfizManage.render(view, host, ctx)
        view  'accounts' | 'students' | 'requests'
        ctx   { api(path, opts), teachers() → [] | null, errHtml(msg), netMsg,
                sessions(studentId, code), person(kind, id), waiting(n), changed() }
              waiting(n): how many requests wait, for the number in the menu
              changed():  something was changed, so other sections refetch
     TehfizManage.open(view, id)    the next render(view) opens this one
     TehfizManage.reset()           forget everything fetched
     TehfizManage.leave()           forget filters and what is open

   Students and children are codes everywhere here: the server has no names.
   Anything that cannot be undone asks for the email or the code to be typed,
   and the server checks it again.

   mg2: on a narrow screen the two long lists are two-line rows, and the whole row opens the record.

   Self-contained: CSS prefix .tmg-, clicks through [data-tmg].
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
if (window.TehfizManage) return;
const VERSION = 'mg2';

let ctx = null, host = null, view = 'accounts', seq = 0, busy = false;
let cache = {};
const blank = () => ({ q: '', filter: 'all', show: 60, open: null, panel: '' });
let V = { accounts: blank(), students: blank(), requests: { tab: 'open', panel: '', pick: {} } };

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n) => (Number(n) || 0).toLocaleString('en');
const plural = (n, one, many) => num(n) + ' ' + (Number(n) === 1 ? one : many || one + 's');
const and = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0]);
const cap = (s) => { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
const DAY = 864e5;
const date = (ms) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
function ago(ms) {
  if (!ms) return 'Never';
  const start = (x) => new Date(x).setHours(0, 0, 0, 0), d = Math.round((start(Date.now()) - start(ms)) / DAY);
  if (d <= 0) return 'Today';
  if (d === 1) return 'Yesterday';
  if (d < 21) return d + ' days ago';
  if (d < 70) return Math.round(d / 7) + ' weeks ago';
  return date(ms);
}
const toast = (m) => { if (window.showToast) window.showToast(m); };

/* ── data ───────────────────────────────────────────────────────────────── */

const M = '/api/admin/manage/', id_ = encodeURIComponent;
async function get(path) { if (!cache[path]) cache[path] = await ctx.api(path); return cache[path]; }
async function teacherList() {
  const t = ctx.teachers() || (await get('/api/admin/teachers')).teachers || [];
  return t.filter((x) => x.status !== 'suspended').sort((a, b) => String(a.name || a.email).localeCompare(String(b.name || b.email)));
}

/* ── pieces ─────────────────────────────────────────────────────────────── */

const btn = (act, label, data, cls) => '<button type="button" class="tmg-btn' + (cls ? ' ' + cls : '') + '" data-tmg="' + act + '"' + (data || '') + '>' + label + '</button>';
const D = (o) => Object.keys(o).map((k) => ' data-' + k + '="' + esc(o[k]) + '"').join('');
const chips = (list, on) => '<span class="tmg-seg" role="group" aria-label="Show">' + list.map(([k, l, n]) =>
  '<button type="button" class="tmg-btn' + (k === on ? ' on' : '') + '" aria-pressed="' + (k === on) + '" data-tmg="filter" data-v="' + k + '">' + l + ' <em>' + num(n) + '</em></button>').join('') + '</span>';
const card = (title, sub, inner) => '<section class="tmg-card"><h3>' + title + '</h3>' + (sub ? '<p class="tmg-sub">' + sub + '</p>' : '') + inner + '</section>';
const tile = (label, value, sub) => '<div class="tmg-tile"><span>' + label + '</span><b>' + value + '</b><i>' + sub + '</i></div>';
const code = (c) => '<span class="tmg-code">' + esc(c) + '</span>';
const tag = (t, warn) => '<span class="tmg-tag' + (warn ? ' warn' : '') + '">' + t + '</span>';
const link = (act, label, data) => '<button type="button" class="tmg-link" data-tmg="' + act + '"' + data + '>' + label + '</button>';
const mail = (to, label) => '<a class="tmg-btn" href="mailto:' + esc([].concat(to).map((x) => encodeURIComponent(x).replace('%40', '@')).join(',')) + '">' + label + '</a>';
/* One thing you can do: what it is, what it means, and its button. The panel
   it opens sits under it. */
const act = (title, text, button, panel) => '<div class="tmg-act"><div><b>' + title + '</b><i>' + text + '</i></div>' + button + '</div>' + (panel || '');
const panel = (inner, danger) => '<form class="tmg-panel' + (danger ? ' danger' : '') + '" data-tmgform="1">' + inner + '<p class="tmg-err" id="tmgErr" role="alert" hidden></p></form>';
const row = (inner) => '<div class="tmg-line">' + inner + '</div>';
const go = (label, danger) => '<button type="submit" class="tmg-btn ' + (danger ? 'danger' : 'pri') + '">' + label + '</button>' + btn('panel', 'Cancel', D({ v: '' }));
const field = (id, label, extra) => '<label class="tmg-f"><span>' + label + '</span><input class="tmg-in" id="' + id + '" autocomplete="off" spellcheck="false"' + (extra || '') + '></label>';
/* A table on a wide screen; on a phone each row is a block, its cells labelled. */
const table = (head, rows) => '<table class="tmg-t"><thead><tr>' + head.map((h) => '<th scope="col">' + h + '</th>').join('') + '</tr></thead><tbody>' +
  rows.map((r) => '<tr><th scope="row">' + r[0] + '</th>' + r.slice(1).map((c, i) => '<td data-l="' + esc(head[i + 1]) + '"><span>' + c + '</span></td>').join('') + '</tr>').join('') + '</tbody></table>';
/* The same list for a narrow screen: two lines a row, the whole row a button. */
const slim = (rows) => '<div class="tmg-slim">' + rows.map((r) => '<button type="button" data-tmg="open" data-id="' + esc(r.id) + '"><span class="a"><b>' + r.t + '</b><span>' + r.r + '</span></span><i>' + r.s + '</i></button>').join('') + '</div>';
const search = (label) => '<input class="tmg-in" type="search" data-tmg-q placeholder="' + label + '" aria-label="' + label + '" value="' + esc(V[view].q) + '">';

/* Choosing a teacher: type a name or email. The list is every teacher who is
   not suspended and not already there. */
const optLabel = (t) => (t.name ? t.name + ' (' + t.email + ')' : t.email);
const teacherField = (list, skip) => field('tmgTeacher', 'Teacher', ' list="tmgTeachers" placeholder="Type a name or email"') +
  '<datalist id="tmgTeachers">' + list.filter((t) => !skip.includes(t.id)).map((t) => '<option value="' + esc(optLabel(t)) + '"></option>').join('') + '</datalist>';
async function chosenTeacher() {
  const v = val('tmgTeacher').toLowerCase(), list = await teacherList();
  const t = v && (list.find((x) => optLabel(x).toLowerCase() === v || x.email.toLowerCase() === v) ||
    ((m) => (m.length === 1 ? m[0] : null))(list.filter((x) => optLabel(x).toLowerCase().includes(v))));
  if (!t) throw new Error('Choose a teacher from the list');
  return t;
}
const val = (id) => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };

/* ── parents and learners ───────────────────────────────────────────────── */

const TYPE = { parent: 'Parent', learner: 'Adult learner', puzzles: 'Puzzles only' };
const typeOf = (a) => cap(a.types.map((t, i) => (i ? TYPE[t].toLowerCase() : TYPE[t])).join(', ')) + (a.teacher ? ', also a teacher' : '');
const isAcc = { all: () => true, parent: (a) => a.types.includes('parent'), learner: (a) => a.types.includes('learner'),
                puzzles: (a) => a.types.includes('puzzles'), suspended: (a) => !!a.suspended_at };

function accountRows(list) {
  const s = V.accounts, q = s.q.trim().toLowerCase();
  const rows = list.filter(isAcc[s.filter]).filter((a) => !q || [a.name, a.email, ...a.records.map((r) => r.code)].some((x) => String(x || '').toLowerCase().includes(q)));
  const recs = (a) => {
    const kids = a.records.filter((r) => r.relation === 'parent'), own = a.records.find((r) => r.relation === 'self');
    return [kids.map((r) => code(r.code)).join(' '), own ? (kids.length ? 'and own record' : 'Own record') + (own.teachers ? '' : ', no teacher yet') : ''].filter(Boolean).join(' ') || '<span class="tmg-dim">None</span>';
  };
  return '<p class="tmg-sub">' + plural(rows.length, 'account') + ', most recently active first. Children show by code: their names never reach us.</p>' +
    (rows.length ? '<div class="tmg-wide">' + table(['Who', 'Type', 'Records', 'Last active', 'Status'], rows.slice(0, s.show).map((a) => [
      link('open', esc(a.name || a.email), D({ id: a.id })) + (a.name ? '<i>' + esc(a.email) + '</i>' : ''), typeOf(a), recs(a), ago(a.last_active),
      (a.suspended_at ? tag('Suspended', 1) : tag('Active')) + (a.open_requests ? ' ' + tag('Asked for a teacher', 1) : '')])) + '</div>' + slim(rows.slice(0, s.show).map((a) => ({ id: a.id, t: esc(a.name || a.email), r: ago(a.last_active),
        s: [typeOf(a), a.records.some((r) => r.relation === 'parent') ? plural(a.records.filter((r) => r.relation === 'parent').length, 'child', 'children') : '', a.suspended_at ? tag('Suspended', 1) : '', a.open_requests ? tag('Asked for a teacher', 1) : ''].filter(Boolean).join(' · ') })))
      : '<p class="tmg-none">Nobody matches.</p>') + more(rows.length);
}
const more = (n) => (n > V[view].show ? '<p>' + btn('more', 'Show ' + Math.min(100, n - V[view].show) + ' more') + '</p>' : '');
const n_ = (list, is) => Object.fromEntries(Object.keys(is).map((k) => [k, list.filter(is[k]).length]));

function accountsHtml(d) {
  const n = n_(d.accounts, isAcc);
  return '<div class="tmg-filters">' + search('Search name, email or a child’s code') +
      chips([['all', 'Everyone', n.all], ['parent', 'Parents', n.parent], ['learner', 'Adult learners', n.learner], ['puzzles', 'Puzzles only', n.puzzles], ['suspended', 'Suspended', n.suspended]], V.accounts.filter) + '</div>' +
    '<section class="tmg-card" id="tmgList">' + accountRows(d.accounts) + '</section>';
}

async function accountHtml(a) {
  const P = V.accounts.panel, first = a.name || a.email, kids = a.records.filter((r) => r.relation === 'parent'), own = a.records.find((r) => r.relation === 'self');
  const on = (k, html) => (P === k ? html() : '');
  let h = '<div class="tmg-crumb">' + link('back', '‹ Parents and learners', '') + '</div>' +
    '<div class="tmg-who"><div><h2>' + esc(first) + '</h2><p class="tmg-sub">' + [a.name ? esc(a.email) : '', typeOf(a)].filter(Boolean).join(' · ') + '</p></div>' +
      '<span class="tmg-seg">' + mail(a.email, 'Email') + btn('activity', 'See activity', D({ k: 'account', id: a.id })) + '</span></div>' +
    (a.suspended_at ? '<div class="tmg-note"><span>Suspended since ' + date(a.suspended_at) + '. They cannot sign in; nothing has been deleted.</span>' + btn('unsuspend', 'Undo suspension') + '</div>' : '');
  const noT = kids.filter((r) => !r.teachers.length).length, open = a.requests.filter((r) => r.status === 'open');
  h += '<div class="tmg-tiles">' + tile('Last active', ago(a.last_active), 'joined ' + date(a.created_at)) +
    (kids.length || a.types.includes('parent') ? tile('Children', num(kids.length), kids.length ? (noT ? num(noT) + ' without a teacher' : 'all have a teacher') : 'none added') : '') +
    (own ? tile('Own record', num(own.lessons_all), (own.lessons_all === 1 ? 'lesson' : 'lessons') + ', ' + (own.teachers.length ? 'with ' + esc(own.teachers.map((t) => t.name).join(', ')) : 'no teacher')) : '') +
    tile('Teacher requests', num(open.length), open.length ? 'waiting, for ' + open.map((r) => esc(r.code)).join(', ') : a.requests.length ? 'waiting, ' + num(a.requests.length) + ' in all' : 'never asked') + '</div>';

  const records = kids.concat(own ? [own] : []);
  if (records.length) {
    const list = P.startsWith('assign:') ? await teacherList() : [];
    h += card(kids.length ? 'Children' + (own ? ' and own record' : '') : 'Their record',
      kids.length ? 'Removing a child signs the parent out of that record and leaves it with its teacher. A record the parent started belongs to them, so it can only be deleted.' : '',
      table([kids.length ? 'Child' : 'Record', 'Teacher', 'Lessons, last 30 days', 'App opened', 'Manage'], records.map((r) => [
        link('student', code(r.code), D({ id: r.id })) + '<i>' + (r.relation === 'self' ? 'their own record' : r.owned ? 'started by this parent' : 'the teacher’s record') + '</i>',
        r.teachers.length ? esc(r.teachers.map((t) => t.name).join(', ')) : '<span class="tmg-dim">No teacher</span>', num(r.lessons), ago(r.opened_at),
        '<span class="tmg-seg">' + btn('panel', r.teachers.length ? 'Change teacher' : 'Assign teacher', D({ v: 'assign:' + r.id })) +
          (r.relation === 'self' ? '' : btn('panel', r.owned ? 'Delete record…' : 'Remove from parent', D({ v: 'child:' + r.id }))) + '</span>'])) +
      records.map((r) => on('assign:' + r.id, () => assignPanel(r, list)) + on('child:' + r.id, () => panel(r.owned
        ? '<b>Delete ' + code(r.code) + ' for good</b><p>This erases ' + plural(r.lessons_all, 'lesson') + ', ' + plural(r.practice, 'practice run') + ' and the memorisation map' +
          (r.teachers.length ? ', and it leaves ' + esc(r.teachers.map((t) => t.name).join(', ')) + '’s list' : '') + '. It cannot be undone.</p>' +
          row(field('tmgConfirm', 'Type ' + esc(r.code) + ' to confirm') + go('Delete for good', 1))
        : '<b>Remove ' + code(r.code) + ' from ' + esc(first) + '</b><p>They stop seeing this child. The record, its lessons and its teacher stay. They can add the child again with the code and PIN.</p>' + row(go('Remove from parent')), r.owned))).join(''));
  }

  const e = a.erases, gone = [e.lessons && plural(e.lessons, 'lesson'), e.practice && plural(e.practice, 'practice run'), e.rounds && plural(e.rounds, 'puzzle round')].filter(Boolean);
  const stay = kids.filter((r) => !r.owned);
  h += '<div class="tmg-row">' + card('Account', '',
      act('Name', a.teacher ? 'If their teacher profile has a name, that one is shown instead.' : 'Shown to the teacher.', btn('panel', 'Edit name', D({ v: 'name' })),
        on('name', () => panel(row(field('tmgName', 'Name', ' maxlength="60" value="' + esc(a.name || '') + '"') + go('Save name'))))) +
      act('Email', 'For someone who moves to another Google account. Their records stay.', btn('panel', 'Change email', D({ v: 'email' })),
        on('email', () => panel('<p>Whoever signs in with the new address gets this account' + (kids.length ? ' and its children' : '') + ', so check the spelling. Everyone signed in now is signed out.' +
          (a.teacher ? ' Their teacher account keeps its own address: change that one under Teachers.' : '') + '</p>' +
          field('tmgEmail', 'New address', ' type="email"') + row(field('tmgConfirm', 'Type ' + esc(a.email) + ' to confirm') + go('Change email'))))) +
      act('Signed-in devices', (a.devices ? plural(a.devices, 'device') + ' with a record open. ' : '') + 'Signing out does not remove anything.', btn('signout', 'Sign out everywhere')) +
      act('Their data', 'The same file they can download themselves, for a data request by email.', btn('export', 'Download'))) +
    card('Stop or delete', '',
      (a.owner ? '<p class="tmg-sub">This is an owner’s own account, so it cannot be suspended.</p>' : a.suspended_at ? act('Suspended', 'They cannot sign in. Nothing has been deleted.', btn('unsuspend', 'Undo suspension'))
        : act('Suspend', 'They cannot sign in. Nothing is deleted' + (stay.length ? ', and children with a code and PIN carry on' : '') + '. You can undo it.', btn('panel', 'Suspend', D({ v: 'suspend' })),
          on('suspend', () => panel('<p>' + esc(first) + ' is signed out everywhere and cannot sign in until you undo this. They are told to write to contact@tehfiz.com. No email is sent.' +
            (kids.some((r) => r.owned) ? ' The children whose record they started open it through this account, so those are signed out too.' : '') +
            (a.teacher ? ' Their teacher account is separate and carries on.' : '') + '</p>' + row(go('Suspend')))))) +
      act('Delete account', 'Deletes the account' + (e.codes.length ? ' and ' + e.codes.map(code).join(', ') + ', which they started' : '') + '. ' +
          (stay.length ? stay.map((r) => code(r.code)).join(', ') + (stay.length === 1 ? ' stays with its teacher. ' : ' stay with their teachers. ') : '') + 'Cannot be undone.', btn('panel', 'Delete…', D({ v: 'delete' }), 'danger'),
        on('delete', () => panel('<b>Delete ' + esc(a.email) + ' for good</b><p>This erases ' + and(['the account'].concat(e.codes.length ? plural(e.codes.length, 'record') + ' (' + e.codes.map(code).join(', ') + ')' : [], gone)) + '. ' + (a.teacher ? 'Their teacher account stays. ' : '') + 'It cannot be undone.</p>' +
          row(field('tmgConfirm', 'Type ' + esc(a.email) + ' to confirm') + go('Delete for good', 1)), 1)))) + '</div>';
  return h;
}

function assignPanel(r, list) {
  const now = r.teachers || [];
  return panel('<b>' + (now.length ? 'Another teacher for ' : 'A teacher for ') + code(r.code) + '</b><p>They see every lesson in this record, including ones another teacher sent. No email is sent.</p>' +
    (now.length ? '<label class="tmg-chk"><input type="checkbox" id="tmgSwap"' + (view === 'accounts' ? ' checked' : '') + '> End access for ' + esc(now.map((t) => t.name).join(', ')) + '. Lessons they sent stay.</label>' : '') +
    row(teacherField(list, now.map((t) => t.id)) + go('Assign')));
}

/* ── students ───────────────────────────────────────────────────────────── */

const noTeacher = (s) => !s.teachers.length;
const never = (s) => s.signin === 'none' && !s.opened_at && !s.parents.length;
const isStu = { all: () => true, noteacher: noTeacher, never, locked: (s) => !!s.locked_until };
const signs = (s) => (s.signin === 'pin' ? 'Code and PIN' : s.signin === 'self' ? 'Own account' + (s.owner && s.owner.name ? ' (' + esc(s.owner.name) + ')' : '')
  : s.signin === 'parent' ? 'Opens through the parent' : s.parents.length ? 'No PIN yet, a parent follows' : 'Not signed in yet');
function state(s) {
  const o = [];
  if (s.locked_until) o.push(tag('Locked out', 1));
  if (s.revoked) o.push(tag('Code stopped', 1));
  if (noTeacher(s)) o.push(tag('No teacher', 1));
  if (never(s)) o.push(tag('Never signed in', 1));
  return o.join(' ') || tag('Fine');
}
function studentRowsHtml(list) {
  const s = V.students, q = s.q.trim().toLowerCase();
  const rows = list.filter(isStu[s.filter]).filter((x) => !q || [x.code, x.owner && x.owner.name, ...x.teachers.flatMap((t) => [t.name, t.email]), ...x.parents.flatMap((p) => [p.name, p.email])]
    .some((v) => String(v || '').toLowerCase().includes(q)));
  return '<p class="tmg-sub">' + plural(rows.length, 'student') + ', newest first.</p>' +
    (rows.length ? '<div class="tmg-wide">' + table(['Code', 'Teacher', 'Parents', 'Signs in with', 'App opened', 'State'], rows.slice(0, s.show).map((x) => [
      link('open', code(x.code), D({ id: x.id })), x.teachers.length ? esc(x.teachers.map((t) => t.name).join(', ')) : '<span class="tmg-dim">None</span>',
      num(x.parents.length), signs(x), ago(x.opened_at), state(x)])) + '</div>' + slim(rows.slice(0, s.show).map((x) => ({ id: x.id, t: code(x.code), r: x.opened_at ? 'opened ' + ago(x.opened_at).toLowerCase() : 'not opened',
        s: [x.teachers.length ? esc(x.teachers.map((t) => t.name).join(', ')) : '', state(x) === tag('Fine') ? '' : state(x)].filter(Boolean).join(' · ') || signs(x) }))) : '<p class="tmg-none">Nobody matches.</p>') + more(rows.length);
}
function studentsHtml(d) {
  const n = n_(d.students, isStu);
  return '<div class="tmg-filters">' + search('Search code, teacher or parent') +
      chips([['all', 'Everyone', n.all], ['noteacher', 'No teacher', n.noteacher], ['never', 'Never signed in', n.never], ['locked', 'Locked out', n.locked]], V.students.filter) + '</div>' +
    '<section class="tmg-card" id="tmgList">' + studentRowsHtml(d.students) + '</section>';
}

async function studentHtml(s) {
  const P = V.students.panel, on = (k, html) => (P === k ? html() : ''), pin = s.signin === 'pin' || s.signin === 'none';
  const list = P === 'assign' ? await teacherList() : [];
  const purge = P === 'delete' ? (await ctx.api('/api/admin/students/' + id_(s.id) + '/purge-preview')).counts || {} : null;
  const mins = s.locked_until ? Math.max(1, Math.ceil((s.locked_until - Date.now()) / 60000)) : 0;
  let help = '';
  if (s.locked_until) help += act('Locked out', 'Too many wrong PINs. Opens again by itself in ' + plural(mins, 'minute') + '.', btn('unlock', 'Unlock now', '', 'pri'));
  if (s.signin === 'pin') help += act('Reset PIN', 'They choose a new one next time they sign in with their code. Signs out their devices.', btn('panel', 'Reset PIN', D({ v: 'pin' })),
    on('pin', () => panel('<p>Their old PIN stops working now, and so does their calendar link if they have one. The code stays ' + code(s.code) + '. The next person to use the code sets the PIN.</p>' + row(go('Reset PIN')))));
  if (s.signin === 'none') help += act('No PIN yet', 'The student sets one the first time they use the code ' + code(s.code) + '.', '');
  if (!pin) help += act('No PIN', s.signin === 'self' ? 'This adult signs in with their own Google account.' : 'This record opens only through the parent who started it.',
    s.owner ? btn('account', 'Open the account', D({ id: s.owner.id })) : '');
  help += act('Signed-in devices', s.devices ? plural(s.devices, 'device') + ', last used ' + ago(s.opened_at).toLowerCase() + '. Parents who follow are signed out of this record as well.' : 'None.', s.devices ? btn('signout', 'Sign out') : '');

  let see = s.teachers.map((t) => act(esc(t.name), 'Teacher since ' + date(t.since) + ', ' + plural(t.lessons, 'lesson') + '.', btn('panel', 'Unassign', D({ v: 'un:' + t.id })),
    on('un:' + t.id, () => panel('<p>' + esc(t.name) + ' no longer sees this student. Lessons they sent stay.' + (s.teachers.length === 1 ? ' The student is then without a teacher.' : '') + '</p>' + row(go('Unassign')))))).join('');
  see += act(s.teachers.length ? 'Another teacher' : 'No teacher', s.teachers.length ? 'A student can have more than one.' : 'The student can still sign in, but no teacher sees them.',
    btn('panel', s.teachers.length ? 'Add another teacher' : 'Assign teacher', D({ v: 'assign' })), on('assign', () => assignPanel(s, list)));
  see += s.parents.map((p) => act(esc(p.name || p.email), 'Parent' + (s.owner && s.owner.id === p.id ? ', keeps this record' : '') + (p.name ? ', ' + esc(p.email) : '') + '.', btn('account', 'Open the account', D({ id: p.id })))).join('') ||
    (s.signin === 'self' ? '' : act('No parents following', 'A parent joins with the code and PIN, or the teacher’s invite.', ''));
  see += act('Delete student', 'Erases lessons and practice. Type the code to confirm.', btn('panel', 'Delete…', D({ v: 'delete' }), 'danger'), on('delete', () => panel(
    '<b>Delete ' + code(s.code) + ' for good</b><p>This erases ' + plural(purge.sessions, 'lesson') + ', every recitation stored for them, their practice and map, and signs out ' + plural(purge.devices, 'device') + '. The code stops working. It cannot be undone.</p>' +
    row(field('tmgConfirm', 'Type ' + esc(s.code) + ' to confirm') + go('Delete for good', 1)), 1)));

  return '<div class="tmg-crumb">' + link('back', '‹ Students', '') + '</div>' +
    '<div class="tmg-who"><div><h2>' + code(s.code) + '</h2><p class="tmg-sub">' + signs(s) + ' · added ' + date(s.created_at) + ' · ' + plural(s.lessons, 'lesson') + (s.last_lesson_at ? ', last ' + ago(s.last_lesson_at).toLowerCase() : '') + '</p></div>' +
      '<span class="tmg-seg">' + state(s) + btn('lessons', 'See lessons', D({ id: s.id, c: s.code })) + btn('activity', 'See activity', D({ k: 'student', id: s.id })) + '</span></div>' +
    '<div class="tmg-row">' + card('Signing in', '', help) + card('Who can see this student', '', see) + '</div>';
}

/* ── teacher requests ───────────────────────────────────────────────────── */

const GOAL = { new: 'New memorisation', revision: 'Revision', tajweed: 'Tajweed', mixed: 'A mix' };
const langs = (t) => { try { const l = JSON.parse(t.languages || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
const words = (s) => String(s || '').toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length > 2);
/* Best first: the gender they asked for, a language in common, wants students,
   then whoever has the fewest. Only an order to look in: every teacher can be chosen. */
function fit(r, teachers) {
  const d = r.details || {}, want = new Set(words(d.languages));
  const score = (t) => (d.teacher && d.teacher !== 'any' ? (String(t.gender || '').toLowerCase() === d.teacher ? 4 : -20) : 0) +
    (langs(t).some((l) => words(l).some((w) => want.has(w))) ? 3 : 0) + (t.recommend_students ? 2 : 0);
  return teachers.map((t) => [score(t), t]).sort((a, b) => b[0] - a[0] || a[1].student_count - b[1].student_count).map((x) => x[1]);
}
const about = (t) => [cap(t.gender), langs(t).join(' and '), t.country, t.recommend_students ? 'wants students' : '', plural(t.student_count, 'student') + ' now'].filter(Boolean).map(esc).join(', ');
const nameOf = (t) => esc(t.name || t.email);
const facts = (l) => '<dl class="tmg-facts">' + l.filter((x) => x[1]).map((x) => '<div><dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd></div>').join('') + '</dl>';

function reqHead(r) {
  const d = r.details || {}, who = esc(r.name || r.email);
  return '<h3>' + who + (r.child ? ', for a child' + (d.age ? ' aged ' + esc(d.age.replace('-', '–')) : '') : '') + '</h3>' +
    '<p class="tmg-sub">Asked ' + ago(r.created_at).toLowerCase() + '. ' + (r.child ? 'Record ' : 'Adult, own record ') + link('student', code(r.code), D({ id: r.student_id })) + '. ' +
    link('account', esc(r.email), D({ id: r.account_id })) + (r.child ? '. All contact is with the parent.' : '') + '</p>';
}
const reqFacts = (r) => { const d = r.details || {}; return facts([['Wants', GOAL[d.goal]], ['Now', d.level], ['Times', [d.times, d.tz && '(' + d.tz + ')'].filter(Boolean).join(' ')], ['Languages', d.languages],
  ['Teacher', d.teacher === 'male' ? 'Male' : d.teacher === 'female' ? 'Female' : 'No preference'], ['Note', d.note]]); };

function openReq(r, teachers, prev) {
  const s = V.requests, best = fit(r, teachers), pick = s.pick[r.id] || (best[0] && best[0].id) || '', more = s.panel === 'other:' + r.id || !best.slice(0, 2).some((t) => t.id === pick);
  const radio = (t) => '<label class="tmg-radio"><input type="radio" name="t-' + esc(r.id) + '" data-tmg-pick="' + esc(r.id) + '" value="' + esc(t.id) + '"' + (t.id === pick ? ' checked' : '') + '><span><b>' + nameOf(t) + '</b><i>' + about(t) + '</i></span></label>';
  const m = (x) => '<div class="tmg-mail"><i>To ' + esc(x.to) + '</i><b>' + esc(x.subject) + '</b><p>' + esc(x.text) + '</p></div>';
  return '<section class="tmg-card">' + reqHead(r) + '<div class="tmg-row"><div>' + reqFacts(r) + '</div><div><b>Teachers who fit best</b>' +
      (best.length ? best.slice(0, 2).map(radio).join('') : '<p class="tmg-none">No approved teachers yet.</p>') +
      (best.length > 2 ? (more ? '<label class="tmg-f"><span>Someone else</span><select class="tmg-in" data-tmg-pick="' + esc(r.id) + '"><option value="">Choose a teacher…</option>' +
        best.slice(2).map((t) => '<option value="' + esc(t.id) + '"' + (t.id === pick ? ' selected' : '') + '>' + nameOf(t) + ' · ' + about(t) + '</option>').join('') + '</select></label>' : link('panel', 'Choose someone else', D({ v: 'other:' + r.id }))) : '') + '</div></div>' +
    (s.panel === 'match:' + r.id && prev ? panel('<b>' + (prev.mail ? 'These two emails are sent when you match them' : 'Email is not set up on this server, so nothing is sent') + '</b><div class="tmg-row">' + m(prev.person) + m(prev.teacher) + '</div>' +
        '<p>Matching adds ' + code(r.code) + ' to that teacher’s Students list.</p>' +
        (prev.mail ? '<label class="tmg-chk"><input type="checkbox" id="tmgNotify" checked> Send both emails</label>' : '') + row(go('Match them')))
      : s.panel === 'close:' + r.id ? panel('<p>Closes the request without a match. Nobody is emailed. The note is only for you.</p>' + row(field('tmgNote', 'Note (optional)', ' maxlength="600"') + go('Close request')))
      : '<span class="tmg-seg">' + (best.length ? btn('panel', 'Preview emails and match', D({ v: 'match:' + r.id }), 'pri') : '') + mail(r.email, 'Email them') + btn('panel', 'Close…', D({ v: 'close:' + r.id })) + '</span>') + '</section>';
}
/* A match, and whether it led anywhere. */
function matchRow(r) {
  const t = r.teacher && r.teacher.name || r.teacher && r.teacher.email, days = Math.floor((Date.now() - r.updated_at) / DAY);
  const text = r.first_lesson_at ? 'First lesson sent ' + date(r.first_lesson_at) + '.' : !r.linked ? 'The teacher no longer has this student.' : 'No lesson yet, ' + (days < 1 ? 'matched today' : plural(days, 'day') + ' on') + '.';
  return act((t ? esc(t) : 'A teacher who has left') + ' and ' + esc(r.name || r.email) + ', matched ' + date(r.updated_at), code(r.code) + ' · ' + text,
    r.first_lesson_at ? tag('Started') : '<span class="tmg-seg">' + (t ? mail([r.email, r.teacher.email], 'Email both') : '') + btn('panel', 'Undo match', D({ v: 'undo:' + r.id })) + '</span>',
    V.requests.panel === 'undo:' + r.id ? panel('<p>' + (t ? esc(t) + ' no longer sees ' + code(r.code) + ', and the' : 'The') + ' request goes back to Waiting. Nobody is emailed, so write to them yourself if they should know.</p>' + row(go('Undo match'))) : '');
}
async function requestsHtml(d) {
  const s = V.requests, of = (k) => d.requests.filter((r) => (k === 'closed' ? r.status === 'closed' || r.status === 'withdrawn' : r.status === k));
  const open = of('open'), matched = of('matched'), closed = of('closed'), id = s.panel.startsWith('match:') ? s.panel.slice(6) : '';
  let prev = null;
  if (id) {
    const r = open.find((x) => x.id === id), t = r && (s.pick[id] || (fit(r, d.teachers)[0] || {}).id);
    if (t) prev = await ctx.api('/api/admin/requests/' + id_(id) + '/preview?teacher_id=' + id_(t));
  }
  let h = '<div class="tmg-filters">' + chips([['open', 'Waiting', open.length], ['matched', 'Matched', matched.length], ['closed', 'Closed', closed.length]], s.tab) + (s.tab === 'open' ? '' : '<span class="tmg-sub">Last 90 days</span>') + '</div>';
  if (s.tab === 'open') {
    h += open.map((r) => openReq(r, d.teachers, r.id === id ? prev : null)).join('') || '<p class="tmg-none">Nobody is waiting for a teacher.</p>';
    const quiet = matched.filter((r) => !r.first_lesson_at);
    if (quiet.length) h += card('After a match', 'Introductions with no lesson yet, so they do not get lost.', quiet.map(matchRow).join(''));
  } else if (s.tab === 'matched') h += matched.length ? card('Matched', '', matched.map(matchRow).join('')) : '<p class="tmg-none">None in the last 90 days.</p>';
  else h += closed.map((r) => '<section class="tmg-card">' + reqHead(r) + reqFacts(r) + '<p class="tmg-sub">' + (r.status === 'withdrawn' ? 'They withdrew it' : 'You closed it') + ' on ' + date(r.updated_at) + '.' + (r.note ? ' Your note: ' + esc(r.note) : '') + '</p></section>').join('') || '<p class="tmg-none">None in the last 90 days.</p>';
  return h;
}

/* ── drawing ────────────────────────────────────────────────────────────── */

const LIST = { accounts: M + 'accounts', students: M + 'students', requests: '/api/admin/requests' };
const one = () => LIST[view] + '/' + id_(V[view].open);
async function paint() {
  const my = ++seq, h = host, v = view, here = () => my === seq && h.isConnected;
  const wait = setTimeout(() => { if (here()) h.innerHTML = '<div class="tmg"><p class="tmg-none">Loading…</p></div>'; }, 200);
  try {
    let html;
    if (v === 'requests') { const d = await get(LIST.requests); ctx.waiting(d.requests.filter((r) => r.status === 'open').length); html = await requestsHtml(d); }
    else if (V[v].open) { const d = await get(one()); html = await (v === 'accounts' ? accountHtml(d.account) : studentHtml(d.student)); }
    else { const d = await get(LIST[v]); html = v === 'accounts' ? accountsHtml(d) : studentsHtml(d); }
    clearTimeout(wait);
    if (!here()) return;
    const box = h.querySelector('.tmg'), top = box ? box.scrollTop : 0;
    h.innerHTML = '<div class="tmg">' + html + '</div>';
    h.firstChild.scrollTop = top;
    const f = h.querySelector('.tmg-panel');
    if (f) { f.scrollIntoView({ block: 'nearest' }); (f.querySelector('.tmg-in') || f.querySelector('button')).focus({ preventScroll: true }); }
  } catch (err) {
    clearTimeout(wait);
    if (!here()) return;
    V[v].panel = '';
    h.innerHTML = '<div class="tmg">' + (V[v].open ? '<div class="tmg-crumb">' + link('back', '‹ Back to the list', '') + '</div>' : '') +
      ctx.errHtml(err.network ? ctx.netMsg : err.status === 404 && err.message === 'not found' ? 'The server does not have this yet: deploy the API that came with this version.' : cap(err.message)) + '</div>';
  }
}
function render(v, h, c) { style(); view = v; host = h; ctx = c; return home(); }
/* From the top, whichever box scrolls: this one, or on a phone the page around it. */
function home() { for (let x = host.querySelector('.tmg') || host; x; x = x.parentElement) x.scrollTop = 0; return paint(); }

/* Run one change. While it runs nothing else can; what went wrong shows in the
   open panel, which keeps what was typed. */
async function run(fn, said) {
  if (busy) return;
  busy = true;
  const h = host, e = document.getElementById('tmgErr'), v = view;
  if (e) e.hidden = true;
  h.setAttribute('aria-busy', 'true');
  try {
    const r = await fn();
    cache = {}; ctx.changed();
    V[v].panel = '';
    if (said) toast(typeof said === 'function' ? said(r) : said);
    if (view === v && h.isConnected) await paint();
  } catch (err) {
    const m = err.network ? ctx.netMsg : cap(err.message || 'Could not save');
    if (e && e.isConnected) { e.textContent = m; e.hidden = false; } else toast(m);
  }
  h.removeAttribute('aria-busy');
  busy = false;
}
const post = (path, body) => ctx.api(path, { method: 'POST', body: body || {} });

/* The open panel's button. What it does depends on the panel. */
function submit() {
  const [k, x] = V[view].panel.split(/:(.*)/), base = view === 'requests' ? '' : one();
  if (view === 'requests') {
    const req = LIST.requests + '/' + id_(x), s = V.requests;
    if (k === 'close') return run(() => post(req, { action: 'close', note: val('tmgNote') }), 'Request closed');
    if (k === 'undo') return run(() => post(req, { action: 'undo' }), 'Match undone');
    if (k === 'match') {
      const n = document.getElementById('tmgNotify'), notify = !!(n && n.checked);
      return run(async () => {
        const d = await get(LIST.requests), r = d.requests.find((y) => y.id === x);
        return post(req, { action: 'match', teacher_id: s.pick[x] || fit(r, d.teachers)[0].id, notify });
      }, (r) => (!notify ? 'Matched. No emails sent' : r.mailed ? 'Matched, and both emailed' : 'Matched, but an email did not send. Write to them yourself'));
    }
    return;
  }
  if (k === 'assign') {
    const sid = view === 'students' ? V.students.open : x, sw = document.getElementById('tmgSwap'), swap = !!(sw && sw.checked), S = '/api/admin/students/' + id_(sid);
    return run(async () => {
      const t = await chosenTeacher(), d = await get(one());
      const old = view === 'students' ? d.student.teachers : d.account.records.find((r) => r.id === sid).teachers;
      await post(S + '/link', { teacherId: t.id });
      if (swap) for (const o of old) if (o.id !== t.id) await post(S + '/unlink', { teacherId: o.id });
      return t;
    }, (t) => 'Assigned to ' + (t.name || t.email));
  }
  if (view === 'students') {
    const S = '/api/admin/students/' + id_(V.students.open);
    if (k === 'un') return run(() => post(S + '/unlink', { teacherId: x }), 'Unassigned');
    if (k === 'pin') return run(() => post(base + '/reset-pin'), 'PIN reset');
    if (k === 'delete') return run(async () => { const r = await post(S + '/purge', { code: val('tmgConfirm') }); V.students.open = null; return r; }, (r) => 'Deleted ' + r.code);
    return;
  }
  if (k === 'name') return run(() => post(base + '/name', { name: val('tmgName') }), 'Name saved');
  if (k === 'email') return run(() => post(base + '/email', { email: val('tmgEmail'), confirm: val('tmgConfirm') }), 'Email changed');
  if (k === 'suspend') return run(() => post(base + '/suspend', { on: true }), 'Suspended');
  if (k === 'child') return run(() => post(base + '/remove-child', { student_id: x, code: val('tmgConfirm') }), document.getElementById('tmgConfirm') ? 'Record deleted' : 'Removed from this parent');
  if (k === 'delete') return run(async () => { const r = await post(base + '/delete', { confirm: val('tmgConfirm') }); V.accounts.open = null; return r; }, (r) => 'Deleted ' + r.email);
}
async function download() {
  try {
    const d = await ctx.api(one() + '/export'), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }));
    a.download = 'tehfiz-account-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } catch (e) { toast(e.network ? ctx.netMsg : cap(e.message)); }
}

document.addEventListener('click', (e) => {
  const t = e.target.closest && e.target.closest('[data-tmg]');
  if (!t || !host || busy) return;
  const a = t.dataset.tmg, v = t.dataset.v, id = t.dataset.id, S = V[view];
  if (a === 'filter') { if (view === 'requests') { S.tab = v; S.panel = ''; } else { S.filter = v; S.show = 60; } return paint(); }
  if (a === 'more') { S.show += 100; return paint(); }
  if (a === 'open') { S.open = id; S.panel = ''; return home(); }
  if (a === 'back') { S.open = null; S.panel = ''; delete cache[LIST[view]]; return home(); }
  if (a === 'panel') { S.panel = S.panel === v ? '' : v; return paint(); }
  if (a === 'student') return ctx.go('students', id);
  if (a === 'account') return ctx.go('accounts', id);
  if (a === 'activity') return ctx.person(t.dataset.k, id);
  if (a === 'lessons') return ctx.sessions(id, t.dataset.c);
  if (a === 'export') return download();
  if (a === 'unsuspend') return run(() => post(one() + '/suspend', { on: false }), 'They can sign in again');
  if (a === 'signout') return run(() => post(one() + '/signout'), 'Signed out');
  if (a === 'unlock') return run(() => post(one() + '/unlock'), 'Unlocked');
});
document.addEventListener('submit', (e) => {
  if (!e.target.matches || !e.target.matches('[data-tmgform]')) return;
  e.preventDefault(); submit();
});
document.addEventListener('input', async (e) => {
  if (!e.target.matches || !e.target.matches('[data-tmg-q]')) return;
  V[view].q = e.target.value; V[view].show = 60;
  const d = await get(LIST[view]), l = document.getElementById('tmgList');   // only the list: the box keeps its caret
  if (l) l.innerHTML = view === 'accounts' ? accountRows(d.accounts) : studentRowsHtml(d.students);
});
document.addEventListener('change', (e) => {
  const k = e.target.dataset && e.target.dataset.tmgPick;
  if (!k || !e.target.value) return;
  V.requests.pick[k] = e.target.value;
  if (V.requests.panel === 'match:' + k) paint();   // the emails name the teacher
});

function style() {
  if (document.getElementById('tmgCss')) return;
  const st = document.createElement('style'); st.id = 'tmgCss';
  st.textContent = `
.tmg{--tmg-line:color-mix(in srgb,var(--ink) 13%,transparent);overflow-y:auto;flex:1;min-height:0;display:flex;flex-direction:column;gap:14px;font:14px/1.45 var(--ui-font);color:var(--ink);padding:2px 2px 24px;}
.tmg>*{flex:none;} [aria-busy="true"]>.tmg{opacity:.6;}
.tmg h2{margin:0;font-size:19px;font-weight:600;overflow-wrap:anywhere;} .tmg h3{margin:0;font-size:15px;font-weight:600;overflow-wrap:anywhere;}
.tmg p{margin:0;} .tmg i{font-style:normal;} .tmg b{font-weight:600;}
.tmg-sub,.tmg-tile i,.tmg-t i{color:var(--ink3);font-size:13px;} .tmg-dim{color:var(--ink3);} .tmg-none{color:var(--ink3);padding:14px 0;}
.tmg-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;}
.tmg-tile{background:var(--parchment2);border-radius:10px;padding:13px 15px;display:flex;flex-direction:column;gap:3px;min-width:0;}
.tmg-tile>span{font-size:13px;color:var(--ink2);} .tmg-tile b{font-size:24px;line-height:1.25;}
.tmg-row{display:flex;flex-wrap:wrap;gap:14px;} .tmg-row>*{flex:1 1 320px;min-width:0;}
.tmg-card{background:var(--parchment2);border-radius:10px;padding:14px 16px;display:flex;flex-direction:column;gap:10px;min-width:0;box-sizing:border-box;}
.tmg-card h3+.tmg-sub{margin-top:-8px;}
.tmg-seg{display:inline-flex;flex-wrap:wrap;gap:6px;align-items:center;}
.tmg-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;min-height:36px;padding:0 12px;border-radius:8px;border:1px solid var(--border2);background:var(--parchment);color:var(--ink2);font:13px var(--ui-font);cursor:pointer;text-decoration:none;white-space:nowrap;}
.tmg-btn:hover{background:var(--parchment3);} .tmg-btn.on,.tmg-btn.pri{background:var(--ink);border-color:var(--ink);color:var(--parchment);} .tmg-btn em{font-style:normal;opacity:.75;}
.tmg-btn.danger{color:var(--red);border-color:var(--red);}
.tmg-in{box-sizing:border-box;min-height:38px;width:100%;border:1px solid var(--border2);border-radius:8px;background:var(--parchment);color:var(--ink);padding:0 10px;font:14px var(--ui-font);max-width:100%;}
.tmg-filters{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;} .tmg-filters .tmg-in{flex:1 1 230px;width:auto;}
.tmg-link{background:none;border:0;padding:0;font:inherit;font-weight:500;color:inherit;text-align:left;text-decoration:underline;text-decoration-color:var(--ink3);text-underline-offset:3px;cursor:pointer;overflow-wrap:anywhere;}
.tmg-code{font-family:'IBM Plex Mono',monospace;font-size:.95em;white-space:nowrap;}
.tmg-tag{display:inline-block;border-radius:6px;padding:1px 7px;font-size:12.5px;background:var(--parchment3);color:var(--ink2);white-space:nowrap;} .tmg-tag.warn{background:color-mix(in srgb,var(--amber) 20%,var(--parchment));color:var(--ink);}
.tmg-who{display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:flex-end;}
.tmg-note{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;border-radius:10px;padding:10px 14px;background:color-mix(in srgb,var(--amber) 20%,var(--parchment));}
.tmg-t{border-collapse:collapse;width:100%;font-size:13.5px;} .tmg-t th,.tmg-t td{text-align:left;vertical-align:top;padding:9px 12px 9px 0;border-bottom:1px solid var(--tmg-line);font-weight:400;}
.tmg-t thead th{font-size:12.5px;font-weight:600;color:var(--ink3);} .tmg-t tbody tr:last-child>*{border-bottom:0;} .tmg-t i{display:block;overflow-wrap:anywhere;}
.tmg-act{display:flex;gap:12px;align-items:center;justify-content:space-between;border-top:1px solid var(--tmg-line);padding-top:10px;} .tmg-act>div{min-width:0;flex:1 1 auto;} .tmg-act>.tmg-btn,.tmg-act>.tmg-seg{flex:none;}
.tmg-act i{display:block;color:var(--ink3);font-size:13px;}
.tmg-panel{display:flex;flex-direction:column;gap:10px;border:1px solid var(--border2);border-radius:10px;background:var(--parchment);padding:12px 14px;} .tmg-panel.danger{border-color:var(--red);}
.tmg-line{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;} .tmg-line .tmg-f{flex:1 1 200px;}
.tmg-f{display:flex;flex-direction:column;gap:4px;min-width:0;} .tmg-f>span{font-size:13px;color:var(--ink2);overflow-wrap:anywhere;}
.tmg-chk{display:flex;gap:8px;align-items:flex-start;} .tmg-chk input,.tmg-radio input{margin:3px 0 0;flex:none;width:16px;height:16px;}
.tmg-radio{display:flex;gap:9px;padding:9px 0;border-bottom:1px solid var(--tmg-line);cursor:pointer;} .tmg-radio i{display:block;color:var(--ink3);font-size:13px;} .tmg-row .tmg-link,.tmg-row .tmg-f{margin-top:9px;}
.tmg-err{color:var(--red);}
.tmg-facts{margin:0;display:flex;flex-direction:column;gap:5px;} .tmg-facts>div{display:grid;grid-template-columns:84px minmax(0,1fr);gap:8px;} .tmg-facts dt{color:var(--ink3);} .tmg-facts dd{margin:0;overflow-wrap:anywhere;}
.tmg-mail{background:var(--parchment2);border-radius:8px;padding:10px 12px;display:flex;flex-direction:column;gap:5px;font-size:13px;} .tmg-mail i{color:var(--ink3);overflow-wrap:anywhere;} .tmg-mail p{white-space:pre-wrap;overflow-wrap:anywhere;}
.tmg button:focus-visible,.tmg-btn:focus-visible,.tmg-in:focus-visible{outline:2px solid var(--ink);outline-offset:2px;}

.tmg-slim{display:none;} .tmg-slim>button{display:block;width:100%;box-sizing:border-box;min-height:52px;text-align:left;background:none;border:0;border-bottom:1px solid var(--tmg-line);padding:10px 0;color:inherit;font:inherit;cursor:pointer;} .tmg-slim>:last-child{border-bottom:0;}
.tmg-slim .a{display:flex;gap:12px;justify-content:space-between;align-items:baseline;} .tmg-slim .a>b{font-weight:500;min-width:0;overflow-wrap:anywhere;} .tmg-slim .a>span{flex:none;color:var(--ink2);font-size:13px;} .tmg-slim i{display:block;color:var(--ink3);font-size:13px;overflow-wrap:anywhere;}
@media(max-width:980px){.tmg-wide{display:none;} .tmg-slim{display:block;}}
@media(max-width:760px){
  .tmg-in{font-size:16px;min-height:44px;} .tmg-link{min-height:36px;}
  .tmg-tiles{grid-template-columns:repeat(2,minmax(0,1fr));} .tmg-btn{min-height:40px;} .tmg-act{flex-wrap:wrap;} .tmg-act>div{flex-basis:200px;}
  .tmg-t,.tmg-t tbody,.tmg-t tr,.tmg-t tbody th,.tmg-t td{display:block;} .tmg-t thead{display:none;}
  .tmg-t tr{border-bottom:1px solid var(--tmg-line);padding:9px 0;} .tmg-t tbody tr:last-child{border-bottom:0;} .tmg-t tbody th,.tmg-t td{border:0;padding:2px 0;}
  .tmg-t td{display:grid;grid-template-columns:110px minmax(0,1fr);} .tmg-t td::before{content:attr(data-l);color:var(--ink3);}
}`;
  document.head.appendChild(st);
}

window.TehfizManage = { version: VERSION, render,
  open: (v, id) => { V[v].open = id; V[v].panel = ''; },
  reset: () => { cache = {}; },
  leave: () => { V = { accounts: blank(), students: blank(), requests: { tab: 'open', panel: '', pick: {} } }; } };
})();
