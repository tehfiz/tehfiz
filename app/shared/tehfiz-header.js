/* ═══════════════════════════════════════════════════════════════════════
   tehfiz-header.js — TehfizHeader — h23
   Loaded by both apps from /app/shared/tehfiz-header.js?v=h23, after
   tehfiz-shared.js. Styles live in tehfiz-shared.css under .tzh-.

   h19 (27 Dec): the phone menu's Pages is one row (one page, two pages, continuous).
   h15 (16 Dec): Learn opens /app/student/?start=learner, so the student app
   shows the Google account's own record, not whatever code the device had.
   h14 (16 Dec, accounts 0025): one Google account, several roles.
     · App switcher (Learn / Puzzles / Teach) at the top of the menu, once
       the account on this device has two or more of them. Read from the
       cached account (localStorage tehfiz_account_me: roles, teacher), so it
       needs no app code; cfg.app names the app it is drawn in ('learn' |
       'teach' | 'puzzles'). appSwitcherHtml(current) gives the same row to a
       page that doesn't use this header (the Puzzles page).
     · Whose record: cfg.people() → {list:[{id,label,sub,current}], pick(id),
       add?:{label,run}} draws a picker under the name in the menu, and a
       round chip with the current person's initial beside the Menu button
       when the list has two or more. refreshPeople() redraws the chip.
   h13 (15 Dec): a Puzzles icon for the menu (Practice and Puzzles are two entries).
   h12 (15 Dec): the phone menu's View has Spread (One / Two pages,
   TehfizSpread in tehfiz-shared.js s33).
   h11 (14 Dec): the wide bar fits itself. Between the phone layout and a
   full-width screen the bar could hold more than the room it had, and the
   position group's text ran out of its boxes. fitBar() now steps down until
   it fits (classes tzh-fit1..4 on the bar, css s26): 1 drops the brand and "p.", and narrows
   the juz list; 2 narrows the juz list and surah further and keeps only the
   icons of Sync / Log in; 3 moves the roomy buttons (My journey, Students,
   Sessions, Hide sessions, Log in) to the Menu only, where they already are;
   4 drops the surah label and the speed beside the auto-scroll icon.
   h10 (8 Dec): two menu icons, practice and joins.

   The one-row header. The bar's own markup is in each app (it has to paint
   before any script runs); this module owns the three things that open from
   it:
     · the menu      — a popover under the Menu button on a wide screen, a
                       drawer from the left on a compact one
     · the View pop  — desktop only; holds the app's existing zoom and
                       auto-scroll controls, moved into #tzhViewPop by markup
     · the Go to sheet — compact only; the position button opens it

   Narrow interface. Each app calls TehfizHeader.init(cfg) once:
     cfg.items()     → [{id, label, icon, run, group:'main'|'tools'|'foot',
                         kbd?, hidden?}]   rebuilt on every open, so an item
                         can depend on state (signed in, installable…)
     cfg.who()       → {name, sub, state:'ok'|'warn'|'off', action?:{label,run}}
     cfg.shortcuts() → [{label, surah, ayah}]   optional, Go to sheet
   and it reads these app globals, all present in both apps:
     SURAH_NAMES, AYAH_COUNTS, JUZ_PAGES (shared), #juzSel, #jumpPageInput,
     jumpToPageFromInput, navigateToVerse, changeMushafZoom,
     fitMushafToScreen, _posNavLast*, _posNavNavigating, _renderPosNavLabel,
     _posNavWaitForScrollArrival, isCompactViewport
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const TEHFIZ_HEADER_VERSION = 'h23';
/* h9: a 'rotation' icon, for Menu → Revision rotation in the teacher app. */
/* h8: flash(text, {tour}) — a small note under the Menu button that goes by
   itself. It replaces the sign-in panels both apps used to open on their
   own: "Sign in from the menu · New here? Take the tour". */
/* h7: the phone menu's View has Pages (Framed / Continuous), as the desktop
   View pop does. In Go to, searching for a surah keeps the list above the
   keyboard: the sheet follows the visible part of the screen
   (visualViewport), the other fields step aside while the list is open, and
   the list is only as tall as the room left. */

let cfg = { items: () => [], who: () => null, shortcuts: () => [], people: null, app: null };
let menuOpen = false, viewOpen = false, gotoOpen = false;

const $ = (id) => document.getElementById(id);
function esc(x) {
  return String(x == null ? '' : x).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function compact() { return document.body.classList.contains('compact-ui'); }

/* Stroke icons, 24-unit grid. Plain SVG rather than emoji so they take the
   text colour and look the same on every platform. */
const ICONS = {
  students: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1M17 4a4 4 0 0 1 0 8M22 21v-1a5 5 0 0 0-3-4.6"/>',
  sessions: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  admin:    '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  invoices: '<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  clock:    '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',   // h22: Student times
  rotation: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',   // h9: Revision rotation
  journey:  '<path d="M4 19c4 0 4-6 8-6s4-6 8-6"/><circle cx="4" cy="19" r="1.5"/><circle cx="20" cy="7" r="1.5"/>',
  import:   '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  gear:     '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',   // h23
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  help:     '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  tour:     '<path d="M3 11l18-8-8 18-2-8z"/>',
  practice: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><path d="M4 4l16 16"/>',
  puzzles:  '<path d="M12 3l2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1z"/>',   // h13
  joins:    '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  hide:     '<path d="M18 15l-6-6-6 6"/>',
  install:  '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 7v7M9 11l3 3 3-3M10 18h4"/>',
  account:  '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v1"/>',
  sync:     '<path d="M21 12a9 9 0 0 1-15.5 6.2M3 12A9 9 0 0 1 18.5 5.8"/><path d="M21 3v6h-6M3 21v-6h6"/>',
  panel:    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
  search:   '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',   // h17
  close:    '<path d="M6 6l12 12M18 6L6 18"/>',
  external: '<path d="M14 3h7v7M21 3l-9 9M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/>',
  prev:     '<path d="M15 6l-6 6 6 6"/>',
  next:     '<path d="M9 6l6 6-6 6"/>',
};
function icon(name, size) {
  const s = size || 20;
  return '<svg class="tzh-ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" ' +
    'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ' +
    'aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
}

/* ── shared scaffolding ─────────────────────────────────────────────────── */
function ensureRoot() {
  let r = $('tzhRoot');
  if (!r) {
    r = document.createElement('div');
    r.id = 'tzhRoot';
    document.body.appendChild(r);
    r.addEventListener('click', onRootClick);
    r.addEventListener('change', onRootChange);
    r.addEventListener('keydown', onRootKey);
  }
  return r;
}

function closeAll() {
  if (menuOpen) closeMenu();
  if (viewOpen) closeView();
  if (gotoOpen) closeGoto();
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && (menuOpen || viewOpen || gotoOpen)) { e.stopPropagation(); closeAll(); }
}, true);

/* An outside press closes a desktop popover. pointerdown, matching the
   position editor, so a press that starts a drag elsewhere still closes it. */
document.addEventListener('pointerdown', (e) => {
  if (viewOpen && !e.target.closest('#tzhViewPop, #tzhViewBtn')) closeView();
  if (menuOpen && !compact() && !e.target.closest('.tzh-menu, #tzhMenuBtn')) closeMenu();
}, true);

/* ── h14: apps and people ─────────────────────────────────────────────── */
const APPS = [
  { id: 'learn', label: 'Learn', href: '/app/student/?start=learner' },
  { id: 'puzzles', label: 'Puzzles', href: '/puzzles/' },
  { id: 'teach', label: 'Teach', href: '/app/teacher/' },
];
function cachedAccount() {
  try {
    if (!localStorage.getItem('tehfiz_account_token')) return null;
    return JSON.parse(localStorage.getItem('tehfiz_account_me') || 'null');
  } catch { return null; }
}
/** The apps this device's account uses, the current one always included. */
function appsFor(current) {
  const a = cachedAccount(), r = (a && a.roles) || [];
  const on = {
    learn: r.includes('learner') || r.includes('parent'),
    puzzles: r.includes('puzzles'),
    teach: !!(a && a.teacher),
  };
  if (current) on[current] = true;
  return APPS.filter((x) => on[x.id]);
}
function appSwitcherHtml(current) {
  // h16 (Emad): only the OTHER apps; you're already in this one.
  const list = appsFor(current).filter((x) => x.id !== current);
  if (!list.length) return '';
  return '<nav class="tzh-apps" aria-label="Other Tehfīz apps"><span class="tzh-apps-l">Open</span>' + list.map((x) =>
    '<a class="tzh-app" href="' + esc(x.href) + '">' + esc(x.label) + '</a>').join('') + '</nav>';
}
function peopleNow() {
  try { const p = cfg.people && cfg.people(); return p && p.list && p.list.length ? p : null; } catch { return null; }
}
const initial = (t) => (String(t || '?').trim().charAt(0) || '?').toUpperCase();
function peopleHtml() {
  const p = peopleNow();
  if (!p || (p.list.length < 2 && !p.add)) return '';
  return '<div class="tzh-people"><div class="tzh-pl-l">Whose record</div>' +
    p.list.map((x) => '<button class="tzh-person" type="button" data-tzh="person" data-pid="' + esc(x.id) + '" aria-pressed="' + !!x.current + '">' +
      '<span class="tzh-av">' + esc(initial(x.label)) + '</span><span class="tzh-pn"><b>' + esc(x.label) + '</b>' +
      (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</span></button>').join('') +
    (p.add ? '<button class="tzh-person tzh-padd" type="button" data-tzh="person-add"><span class="tzh-av">+</span><span class="tzh-pn"><b>' +
      esc(p.add.label) + '</b></span></button>' : '') + '</div>';
}
function refreshPeople() {
  const btn = $('tzhMenuBtn');
  if (!btn) return;
  let chip = $('tzhPersonBtn');
  const p = peopleNow();
  const cur = p && p.list.length >= 2 ? p.list.find((x) => x.current) : null;
  if (!cur) { if (chip) chip.remove(); return; }
  if (!chip) {
    chip = document.createElement('button');
    chip.id = 'tzhPersonBtn'; chip.type = 'button'; chip.className = 'tzh-btn tzh-pchip';
    chip.addEventListener('click', () => openMenu());
    btn.insertAdjacentElement('afterend', chip);
  }
  chip.textContent = initial(cur.label);
  chip.title = 'Whose record: ' + cur.label;
  chip.setAttribute('aria-label', 'Whose record: ' + cur.label);
}
(function () {
  const st = document.createElement('style');
  st.textContent =
    '.tzh-apps{display:flex;gap:4px;margin:8px 0 4px;align-items:center;}' +
    '.tzh-apps-l{font-size:11px;letter-spacing:.06em;text-transform:uppercase;opacity:.7;margin-right:4px;}' +
    '.tzh-app{flex:1;text-align:center;font-size:13px;font-weight:600;padding:6px 8px;border-radius:8px;' +
      'border:1px solid currentColor;color:inherit;text-decoration:none;opacity:.8;}' +
    '.tzh-app.on{background:rgba(127,127,127,.25);opacity:1;}' +
    '.tzh-people{margin-top:10px;display:flex;flex-direction:column;gap:4px;}' +
    '.tzh-pl-l{font-size:11px;letter-spacing:.06em;text-transform:uppercase;opacity:.7;}' +
    '.tzh-person{display:flex;align-items:center;gap:10px;width:100%;padding:6px 8px;border-radius:10px;' +
      'border:1px solid transparent;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;}' +
    '.tzh-person[aria-pressed="true"]{border-color:currentColor;background:rgba(127,127,127,.15);}' +
    '.tzh-person:hover{background:rgba(127,127,127,.12);}' +
    '.tzh-av{width:28px;height:28px;flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;' +
      'font-size:13px;font-weight:700;border:1.5px solid currentColor;}' +
    '.tzh-pn{display:flex;flex-direction:column;min-width:0;}.tzh-pn b{font-size:14px;font-weight:600;}' +
    '.tzh-pn small{font-size:12px;opacity:.75;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
    '.tzh-padd .tzh-av{border-style:dashed;}' +
    '.tzh-bar .tzh-pchip{width:34px;min-width:34px;padding:0;border-radius:50%;font-weight:700;font-size:14px;}';
  document.head.appendChild(st);
})();

/* ── menu ───────────────────────────────────────────────────────────────── */
function menuHtml() {
  const items = (cfg.items() || []).filter((x) => x && !x.hidden);
  const who = cfg.who ? cfg.who() : null;
  const byGroup = (g) => items.filter((x) => (x.group || 'tools') === g);
  const row = (x) =>
    '<button class="tzh-mi" type="button" data-tzh-item="' + esc(x.id) + '">' +
      icon(x.icon || 'next') + '<span class="tzh-mi-l">' + esc(x.label) + '</span>' +
      (x.kbd ? '<kbd class="tzh-kbd">' + esc(x.kbd) + '</kbd>' : '') +
    '</button>';
  const sep = '<div class="tzh-sep-h" role="separator"></div>';

  const head = '<div class="tzh-mh">' +
    '<div class="tzh-mh-top"><span class="tzh-mh-brand">Tehfīz</span>' +
      '<button class="tzh-x" type="button" data-tzh="close" aria-label="Close menu">' + icon('close', 18) + '</button></div>' +
    (cfg.app ? appSwitcherHtml(cfg.app) : '') +
    (who
      ? '<div class="tzh-mh-name">' + esc(who.name || '') + '</div>' +
        (who.sub ? '<div class="tzh-mh-sub"><span class="tzh-dot ' + esc(who.state || 'off') + '"></span>' +
          esc(who.sub) + '</div>' : '') +
        (who.action ? '<button class="tzh-mh-act" type="button" data-tzh="who-action">' +
          esc(who.action.label) + '</button>' : '')
      : '') +
    peopleHtml() +
  '</div>';

  const view = compact() ? sep +
    '<div class="tzh-mlabel tzh-mlabel-row"><span>View</span>' + ($('pageStyleChoice') ? gearHtml('tzh-step') : '') + '</div>' +
    '<div class="tzh-mrow"><span>Text size</span>' +
      '<button class="tzh-step" type="button" data-tzh="zoom" data-d="-1" aria-label="Smaller">−</button>' +
      '<button class="tzh-step" type="button" data-tzh="zoom" data-d="1" aria-label="Larger">+</button>' +
      '<button class="tzh-step tzh-step-w" type="button" data-tzh="fit">Fit</button></div>' +
    (window.TehfizLines && $('viewPagesChoice') ? '<div class="tzh-mrow"><span>Line spacing</span>' + TehfizLines.row('tzh-step tzh-step-w tzh-seg') + '</div>' : '') +
    (autoscrollOn()
      ? '<div class="tzh-mrow"><span>Auto-scroll speed</span>' +
          '<button class="tzh-step" type="button" data-tzh="speed" data-d="-1" aria-label="Slower">−</button>' +
          '<span class="tzh-speed" id="tzhSpeed">' + esc(speedText()) + '</span>' +
          '<button class="tzh-step" type="button" data-tzh="speed" data-d="1" aria-label="Faster">+</button></div>'
      : '') +
    (window.TehfizMushaf && $('viewPagesChoice')
      ? (() => { const m = TehfizMushaf.rows('tzh-step tzh-step-w tzh-seg');
          return '<div class="tzh-mrow"><span>Mushaf</span>' + m.mushaf + '</div>' +
            (m.lines ? '<div class="tzh-mrow"><span>Lines</span>' + m.lines + '</div>' : '') +
            (m.note ? '<p class="mz-note">' + esc(m.note) + '</p>' : ''); })()
      : '') +
    (window.TehfizPageStyle && $('viewPagesChoice')
      ? '<div class="tzh-mrow"><span>Pages</span>' + TehfizPageStyle.viewBtns('tzh-step tzh-step-w tzh-seg', window.innerWidth < 640) + '</div>'
      : '')
    : '';

  const main = byGroup('main'), tools = byGroup('tools'), foot = byGroup('foot');
  return '<div class="tzh-menu" role="menu" aria-label="Menu">' + head +
    '<div class="tzh-mbody">' +
      main.map(row).join('') + view +
      (tools.length ? sep + tools.map(row).join('') : '') +
    '</div>' +
    (foot.length ? '<div class="tzh-mfoot">' + foot.map((x) =>
      x.href
        ? '<a class="tzh-mf" href="' + esc(x.href) + '" target="_blank" rel="noopener">' + esc(x.label) + ' ' + icon('external', 14) + '</a>'
        : '<button class="tzh-mf" type="button" data-tzh-item="' + esc(x.id) + '">' + esc(x.label) + '</button>'
    ).join('') + '</div>' : '') +
  '</div>';
}

function openMenu() {
  closeView(); closeGoto();
  const root = ensureRoot();
  let wrap = $('tzhMenuWrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.id = 'tzhMenuWrap'; root.appendChild(wrap); }
  wrap.className = 'tzh-menu-wrap ' + (compact() ? 'is-drawer' : 'is-pop');
  wrap.innerHTML = (compact() ? '<div class="tzh-scrim" data-tzh="close"></div>' : '') + menuHtml();
  if (!compact()) {
    const b = $('tzhMenuBtn').getBoundingClientRect();
    const m = wrap.querySelector('.tzh-menu');
    m.style.top = Math.round(b.bottom + 6) + 'px';
    m.style.left = Math.round(Math.max(8, b.left)) + 'px';
  }
  menuOpen = true;
  $('tzhMenuBtn').setAttribute('aria-expanded', 'true');
  requestAnimationFrame(() => {
    wrap.classList.add('on');
    const first = wrap.querySelector('.tzh-mi, .tzh-x');
    if (first) first.focus({ preventScroll: true });
  });
}
function closeMenu() {
  const wrap = $('tzhMenuWrap');
  menuOpen = false;
  const b = $('tzhMenuBtn');
  if (b) b.setAttribute('aria-expanded', 'false');
  if (wrap) { wrap.classList.remove('on'); setTimeout(() => { if (!menuOpen) wrap.innerHTML = ''; }, 200); }
}
function toggleMenu() { if (menuOpen) closeMenu(); else openMenu(); }
function refreshMenu() { if (menuOpen) openMenu(); }

function autoscrollOn() {
  const w = $('tzhAsWrap');
  return !!w && w.style.display !== 'none';
}
function speedText() {
  const l = $('asSpeedLabel');
  const t = l ? l.textContent.trim() : '';
  return t || '1x';
}

/* ── View popover (desktop) ─────────────────────────────────────────────── */
function openView() {
  closeMenu();
  const pop = $('tzhViewPop'), btn = $('tzhViewBtn');
  if (!pop || !btn) return;
  const r = btn.getBoundingClientRect();
  pop.hidden = false;
  pop.style.top = Math.round(r.bottom + 6) + 'px';
  pop.style.right = Math.round(Math.max(8, window.innerWidth - r.right)) + 'px';
  viewOpen = true;
  btn.setAttribute('aria-expanded', 'true');
}
function closeView() {
  const pop = $('tzhViewPop'), btn = $('tzhViewBtn');
  viewOpen = false;
  if (pop) pop.hidden = true;
  if (btn) btn.setAttribute('aria-expanded', 'false');
}
/* h23: the settings wheel in View. It opens Settings → Display at the page's
   own settings (page style, side by side, line spacing). */
function gearHtml(cls, attr, label) {
  const l = label || 'Mushaf and display settings';
  return '<button type="button" class="' + (cls || 'vc-btn') + ' tzh-gear" ' + (attr || 'data-tzh-display') + ' title="' + l + '" aria-label="' + l + '">' + icon('gear', 17) + '</button>';
}
function openDisplay() {
  closeView(); closeMenu();
  if (window.TehfizLearner && TehfizLearner.openSettingsOn) TehfizLearner.openSettingsOn('display');
  else { openSettings(); if (typeof switchSetTab === 'function') switchSetTab('display'); }
  const at = $('pageStyleChoice');
  if (at) requestAnimationFrame(() => at.parentElement.scrollIntoView({ block: 'start' }));
}
document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-tzh-display]')) openDisplay(); });
function toggleView() { if (viewOpen) closeView(); else openView(); }

/* ── position ───────────────────────────────────────────────────────────── */
function curPage() { const v = mzFromNo(($('jumpPageInput') || {}).value); return v >= 1 && v <= mzPages() ? v : 1; }
function curJuz() {
  const v = parseInt(($('juzSel') || {}).value, 10);
  if (v >= 1) return v;
  const pg = curPage();
  return mzJuzOfPage(pg);
}
function curVerse() {
  const s = (typeof _posNavLastSurah !== 'undefined' && _posNavLastSurah) || 0;
  const a = (typeof _posNavLastAyah !== 'undefined' && _posNavLastAyah) || 0;
  return { s, a };
}

/* Called by _renderPosNavLabel (shared) whenever the live position moves, and
   by the page steppers. Writes the compact position button. */
function syncPosition() {
  const main = $('tzhGotoMain'), sub = $('tzhGotoSub');
  if (!main) return;
  const { s, a } = curVerse();
  main.textContent = s ? (SURAH_NAMES[s - 1] || '') + (a ? ' ' + s + ':' + a : '') : '—';
  if (sub) sub.textContent = 'Juz ' + curJuz() + ' · page ' + mzNo(curPage());
  if (gotoOpen) {
    const p = $('tzhGtPage');
    if (p && document.activeElement !== p) p.value = mzNo(curPage());
  }
}

function stepPage(d) {
  const pg = Math.max(1, Math.min(mzPages(), curPage() + d));
  if (typeof jumpToPageFromInput === 'function') jumpToPageFromInput(pg);
  const p = $('tzhGtPage'); if (p) p.value = mzNo(pg);
  _gtMode = 'page'; gotoLabel();
}

/* Same sequence as confirmPosNavEdit() in the shared file — the label is set to
   the target at once, and live tracking is paused until the scroll arrives. */
async function goVerse(s, a) {
  s = Math.max(1, Math.min(114, s | 0));
  a = Math.max(1, Math.min(AYAH_COUNTS[s - 1] || 1, a | 0));
  _posNavNavigating = true;
  _posNavLastSurah = s;
  _posNavLastAyah = a;
  _renderPosNavLabel(s, a);
  await navigateToVerse(s, a, 1);
  _posNavWaitForScrollArrival(s, a);
  /* Live tracking stays paused until the scroll arrives, and nothing re-reads
     the page once it does — the page number would sit stale until the next
     scroll. Read it once, as soon as tracking resumes. */
  const t0 = Date.now();
  (function settle() {
    if (_posNavNavigating && Date.now() - t0 < 3600) { setTimeout(settle, 150); return; }
    if (typeof updateLivePosition_cheap === 'function') updateLivePosition_cheap();
    syncPosition();
  })();
}

/* ── Go to sheet (compact) ──────────────────────────────────────────────── */
function gotoHtml() {
  const { s, a } = curVerse();
  const surah = s || 1, ayah = a || 1;
  const juzOpts = Array.from(($('juzSel') || { options: [] }).options)
    .filter((o) => o.value)
    .map((o) => '<option value="' + esc(o.value) + '"' + (+o.value === curJuz() ? ' selected' : '') + '>' +
      esc(o.textContent) + '</option>').join('');
  /* Surah is a search box, like the desktop position editor (h2): type a name,
     a number, or a common spelling — surahMatches() in the shared file is the
     same search. The chosen number lives in the hidden #tzhGtSurah. */
  const surBox = '<div class="tzh-sp">' +
    '<input id="tzhGtSurahQ" type="text" autocomplete="off" spellcheck="false" enterkeyhint="next" ' +
      'role="combobox" aria-expanded="false" aria-controls="tzhGtList" aria-label="Surah" ' +
      'placeholder="Type a name or number" value="' + esc(surahText(surah)) + '">' +
    '<input type="hidden" id="tzhGtSurah" value="' + surah + '">' +
    '<div class="tzh-sp-list" id="tzhGtList" role="listbox" hidden></div></div>';
  const sc = (cfg.shortcuts ? cfg.shortcuts() : []) || [];
  return '<div class="tzh-scrim" data-tzh="close"></div>' +
    '<div class="tzh-sheet" role="dialog" aria-modal="true" aria-labelledby="tzhGtTitle">' +
      '<div class="tzh-grab"></div>' +
      '<div class="tzh-sheet-head"><h2 id="tzhGtTitle">Go to</h2>' +
        '<button class="tzh-x tzh-x-light" type="button" data-tzh="close" aria-label="Close">' + icon('close', 16) + '</button></div>' +
      /* h4: picking the juz already shown in a <select> fires no change, so
         the start of the current juz gets its own button. */
      '<div class="tzh-f"><span>Juz</span><div style="display:flex;gap:8px;align-items:center;">' +
        '<select id="tzhGtJuz" aria-label="Juz" style="flex:1;min-width:0;">' + juzOpts + '</select>' +
        '<button class="tzh-chip" type="button" data-tzh="juzstart" style="flex:none;">Start of Juz ' + curJuz() + '</button>' +
      '</div></div>' +
      '<div class="tzh-f2">' +
        '<div class="tzh-f"><span>Surah</span>' + surBox + '</div>' +
        '<label class="tzh-f">Ayah<input id="tzhGtAyah" type="number" inputmode="numeric" min="1" max="' +
          (AYAH_COUNTS[surah - 1] || 1) + '" value="' + ayah + '"></label>' +
      '</div>' +
      '<div class="tzh-f"><span>Page</span><div class="tzh-pager">' +
        '<button class="tzh-pg" type="button" data-tzh="page" data-d="-1" aria-label="Previous page">' + icon('prev', 18) + '</button>' +
        '<input id="tzhGtPage" type="number" inputmode="numeric" min="' + mzNo(1) + '" max="' + mzNo(mzPages()) + '" value="' + mzNo(curPage()) + '" aria-label="Page number">' +
        '<button class="tzh-pg" type="button" data-tzh="page" data-d="1" aria-label="Next page">' + icon('next', 18) + '</button>' +
      '</div></div>' +
      (sc.length ? '<div class="tzh-f"><span>This session</span><div class="tzh-chips">' +
        sc.map((x, i) => '<button class="tzh-chip" type="button" data-tzh="sc" data-i="' + i + '">' + esc(x.label) + '</button>').join('') +
        '</div></div>' : '') +
      '<button class="tzh-go" type="button" data-tzh="go" id="tzhGtGo">Go to ' + surah + ':' + ayah + '</button>' +
    '</div>';
}
let _shortcuts = [];
/* What Go goes to: the verse in Surah/Ayah, or the page in Page — whichever
   was touched last, and the button says which (h3). */
let _gtMode = 'verse';
function openGoto() {
  _gtMode = 'verse';
  closeMenu(); closeView();
  const root = ensureRoot();
  let wrap = $('tzhGotoWrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.id = 'tzhGotoWrap'; wrap.className = 'tzh-goto-wrap'; root.appendChild(wrap); }
  _shortcuts = (cfg.shortcuts ? cfg.shortcuts() : []) || [];
  wrap.innerHTML = gotoHtml();
  gotoOpen = true;
  fitGoto();
  requestAnimationFrame(() => wrap.classList.add('on'));
}
function closeGoto() {
  const wrap = $('tzhGotoWrap');
  gotoOpen = false;
  fitGoto();
  if (wrap) { wrap.classList.remove('on'); setTimeout(() => { if (!gotoOpen) wrap.innerHTML = ''; }, 220); }
}
function surahText(n) { return n ? n + '. ' + (SURAH_NAMES[n - 1] || '') : ''; }
let _spHi = 0;
function spRender(q) {
  const list = $('tzhGtList'); if (!list) return;
  const hits = surahMatches(String(q || '').replace(/^\s*\d+\.\s*/, ''), 114);
  _spHi = 0;
  list.innerHTML = hits.length
    ? hits.map((x, i) => '<button type="button" role="option" class="tzh-sp-opt' + (i === 0 ? ' hi' : '') +
        '" data-tzh="sp-pick" data-num="' + x.num + '"><span class="tzh-sp-n">' + x.num + '</span>' +
        '<span class="tzh-sp-name">' + esc(x.name) + '</span><span class="tzh-sp-v">' + AYAH_COUNTS[x.num - 1] + ' v</span></button>').join('')
    : '<div class="tzh-sp-empty">No surah matches</div>';
  list.hidden = false;
  const q2 = $('tzhGtSurahQ'); if (q2) q2.setAttribute('aria-expanded', 'true');
  const sh = document.querySelector('#tzhGotoWrap .tzh-sheet'); if (sh) sh.classList.add('searching');
  fitGoto();
}
/* h7: keep the Go to sheet, and the surah list in it, above the keyboard. */
function fitGoto() {
  const wrap = $('tzhGotoWrap');
  if (!wrap) return;
  const vv = window.visualViewport;
  if (!gotoOpen || !vv) { wrap.style.top = ''; wrap.style.height = ''; wrap.style.bottom = ''; return; }
  wrap.style.top = vv.offsetTop + 'px'; wrap.style.height = vv.height + 'px'; wrap.style.bottom = 'auto';
  const sheet = wrap.querySelector('.tzh-sheet'), list = $('tzhGtList');
  if (sheet) sheet.style.maxHeight = Math.round(vv.height * 0.92) + 'px';
  if (!sheet || !list || list.hidden) { if (list) list.style.maxHeight = ''; return; }
  const room = vv.height - list.getBoundingClientRect().top + vv.offsetTop - 24;
  list.style.maxHeight = Math.max(132, Math.min(420, Math.round(room))) + 'px';
}
if (window.visualViewport) {
  ['resize', 'scroll'].forEach((t) => window.visualViewport.addEventListener(t, () => { if (gotoOpen) fitGoto(); }));
}
function spClose() {
  const list = $('tzhGtList'); if (list) list.hidden = true;
  const sh = document.querySelector('#tzhGotoWrap .tzh-sheet'); if (sh) sh.classList.remove('searching');
  fitGoto();
  const q = $('tzhGtSurahQ'), h = $('tzhGtSurah');
  if (q) { q.setAttribute('aria-expanded', 'false'); if (h) q.value = surahText(+h.value); }
}
function spPick(num) {
  const h = $('tzhGtSurah'), a = $('tzhGtAyah');
  if (h) h.value = num;
  if (a) { a.max = AYAH_COUNTS[num - 1] || 1; a.value = 1; }
  _gtMode = 'verse';
  spClose(); gotoLabel();
  if (a) { a.focus(); a.select(); }
}
function gtPageVal() { return Math.max(1, Math.min(mzPages(), mzFromNo(($('tzhGtPage') || {}).value) || 1)); }
function gotoLabel() {
  const b = $('tzhGtGo'); if (!b) return;
  if (_gtMode === 'page') { b.textContent = 'Go to page ' + mzNo(gtPageVal()); return; }
  const s = +($('tzhGtSurah') || {}).value || 1;
  const a = +($('tzhGtAyah') || {}).value || 1;
  b.textContent = 'Go to ' + s + ':' + a;
}

/* ── events ─────────────────────────────────────────────────────────────── */
function runItem(id) {
  const x = (cfg.items() || []).find((i) => i && i.id === id);
  closeMenu();
  if (x && typeof x.run === 'function') {
    // After the close, so an item that opens a modal is not under the drawer.
    setTimeout(() => { try { x.run(); } catch (e) { console.error('TehfizHeader item', id, e); } }, 0);
  }
}

function onRootClick(e) {
  const it = e.target.closest('[data-tzh-item]');
  if (it) { runItem(it.dataset.tzhItem); return; }
  const t = e.target.closest('[data-tzh]');
  if (!t) return;
  const act = t.dataset.tzh;
  if (act === 'close') { closeAll(); return; }
  if (act === 'who-action') {
    const w = cfg.who && cfg.who();
    closeMenu();
    if (w && w.action && w.action.run) setTimeout(w.action.run, 0);
    return;
  }
  if (act === 'person' || act === 'person-add') {
    const p = peopleNow();
    closeMenu();
    if (p) setTimeout(() => { if (act === 'person') p.pick(t.dataset.pid); else if (p.add) p.add.run(); }, 0);
    return;
  }
  if (act === 'zoom') { changeMushafZoom(+t.dataset.d); return; }
  if (act === 'fit') { fitMushafToScreen(); return; }
  // The shared click handler (TehfizPageStyle) has already switched the style;
  // redraw the menu so the pressed button follows.
  if (act === 'pages') { setTimeout(refreshMenu, 0); return; }
  if (act === 'speed') {
    changeAutoScrollSpeed(+t.dataset.d * AUTOSCROLL_STEP);   // h19: View has the slider alone now
    const sp = $('tzhSpeed'); if (sp) sp.textContent = speedText();
    return;
  }
  if (act === 'page') { stepPage(+t.dataset.d); return; }
  if (act === 'sp-pick') { spPick(+t.dataset.num); return; }
  if (act === 'go') {
    if (_gtMode === 'page') { const pg = gtPageVal(); closeGoto(); jumpToPageFromInput(pg); return; }
    const s = +$('tzhGtSurah').value || 1, a = +$('tzhGtAyah').value || 1;
    closeGoto(); goVerse(s, a); return;
  }
  if (act === 'juzstart') {
    const j = curJuz();
    closeGoto();
    if (typeof goToJuz === 'function') goToJuz(j);
    return;
  }
  if (act === 'sc') {
    const x = _shortcuts[+t.dataset.i];
    closeGoto();
    if (x) goVerse(x.surah, x.ayah);
  }
}
function onRootChange(e) {
  const id = e.target.id;
  if (id === 'tzhGtJuz') { closeGoto(); if (typeof goToJuz === 'function') goToJuz(e.target.value); return; }
  if (id === 'tzhGtAyah') { _gtMode = 'verse'; gotoLabel(); return; }
  /* Page no longer jumps on change: leaving the box (often by tapping Go)
     fired it, then Go ran too. Go, or Enter, does the jump. */
  if (id === 'tzhGtPage') { e.target.value = gtPageVal(); _gtMode = 'page'; gotoLabel(); }
}
function onRootKey(e) {
  if (e.target.id === 'tzhGtSurahQ') {
    const opts = Array.from(document.querySelectorAll('#tzhGtList .tzh-sp-opt'));
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!opts.length) return;
      _spHi = Math.max(0, Math.min(opts.length - 1, _spHi + (e.key === 'ArrowDown' ? 1 : -1)));
      opts.forEach((o, i) => o.classList.toggle('hi', i === _spHi));
      opts[_spHi].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (opts[_spHi]) spPick(+opts[_spHi].dataset.num);
    }
    return;
  }
  if (e.key !== 'Enter') return;
  if (e.target.id === 'tzhGtAyah') { e.preventDefault(); $('tzhGtGo').click(); }
  if (e.target.id === 'tzhGtPage') { e.preventDefault(); _gtMode = 'page'; $('tzhGtGo').click(); }
}
document.addEventListener('input', (e) => {
  if (!e.target) return;
  if (e.target.id === 'tzhGtAyah') { _gtMode = 'verse'; gotoLabel(); }
  if (e.target.id === 'tzhGtPage') { _gtMode = 'page'; gotoLabel(); }
  if (e.target.id === 'tzhGtSurahQ') spRender(e.target.value);
});
/* On a phone, tapping a result used to blur the search box first; the
   keyboard then closed, the sheet dropped, and the tap landed on whatever
   had moved under the finger — usually nothing. Keeping focus in the box
   until the click arrives means nothing moves. Scrolling the list still works:
   this only cancels the focus change, not the touch. */
['pointerdown', 'mousedown'].forEach((t) => document.addEventListener(t, (e) => {
  if (e.target && e.target.closest && e.target.closest('#tzhGtList')) e.preventDefault();
}));
/* Focusing the box empties it and drops the whole list open, so it reads as a
   search rather than a value — the same choice the desktop editor made. */
document.addEventListener('focusin', (e) => {
  if (e.target && e.target.id === 'tzhGtSurahQ') { e.target.value = ''; spRender(''); }
});
/* Leaving without picking puts the current surah back in the box. An option
   tap focuses the option first, so this waits a beat and checks. */
document.addEventListener('focusout', (e) => {
  if (e.target && e.target.id === 'tzhGtSurahQ') setTimeout(() => {
    const a = document.activeElement;
    if (a && a.closest && a.closest('#tzhGtList')) return;
    spClose();
  }, 150);
});

/* Crossing the compact boundary with something open would leave a drawer on
   a desktop or a popover on a phone. Close rather than morph. */
let _wasCompact = null;
window.addEventListener('resize', () => {
  const c = compact();
  if (_wasCompact !== null && c !== _wasCompact) closeAll();
  _wasCompact = c;
});

/* A short note pointing at the Menu button. Goes after `ms`, or at the
   first tap or key anywhere; a tap on its link runs opts.tour. Never over
   an open menu, a dialog or the tour, and not when the button is hidden. */
let flashEl = null, flashT = 0;
function unflash() {
  clearTimeout(flashT);
  if (!flashEl) return;
  const el = flashEl; flashEl = null;
  el.classList.remove('on');
  setTimeout(() => el.remove(), 220);
  document.removeEventListener('pointerdown', onFlashAway, true);
  document.removeEventListener('keydown', unflash, true);
  window.removeEventListener('resize', unflash);
}
function onFlashAway(e) { if (!(flashEl && flashEl.contains(e.target))) unflash(); }
function flash(text, opts) {
  opts = opts || {};
  const btn = $('tzhMenuBtn');
  if (!btn || flashEl || menuOpen) return false;
  const r = btn.getBoundingClientRect();
  if (!r.width || !r.height) return false;
  const shown = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  if ([...document.querySelectorAll('.modal-bg.open, [aria-modal="true"]')].some(shown)) return false;
  const el = document.createElement('div');
  el.className = 'tzh-flash'; el.setAttribute('role', 'status');
  el.innerHTML = '<span>' + esc(text) + '</span>' +
    (opts.tour ? ' <button type="button" class="tzh-flash-a">' + esc(opts.tourLabel || 'Take the tour') + '</button>' : '');
  document.body.appendChild(el);
  const w = el.offsetWidth, left = Math.max(8, Math.min(r.left, innerWidth - w - 8));
  el.style.left = left + 'px'; el.style.top = (r.bottom + 8) + 'px';
  el.style.setProperty('--tzh-flash-x', Math.max(10, Math.min(w - 18, r.left + r.width / 2 - left - 6)) + 'px');
  const a = el.querySelector('.tzh-flash-a');
  if (a) a.addEventListener('click', () => { unflash(); try { opts.tour(); } catch (e) {} });
  flashEl = el;
  requestAnimationFrame(() => el.classList.add('on'));
  document.addEventListener('pointerdown', onFlashAway, true);
  document.addEventListener('keydown', unflash, true);
  window.addEventListener('resize', unflash);
  flashT = setTimeout(unflash, opts.ms || 8000);
  return true;
}

/* h11: step the wide bar down until it fits (see the note at the top). */
const FIT_N = 4;
let fitQ = 0;
function fitBar() {
  fitQ = 0;
  const bar = $('topbar'); if (!bar) return;
  for (let i = 1; i <= FIT_N; i++) bar.classList.remove('tzh-fit' + i);
  if (compact()) return;
  for (let i = 1; i <= FIT_N && bar.scrollWidth > bar.clientWidth + 1; i++) bar.classList.add('tzh-fit' + i);
}
function fitSoon() { if (!fitQ) fitQ = requestAnimationFrame(fitBar); }
window.addEventListener('resize', fitSoon);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSoon);

function init(c) {
  cfg = { ...cfg, ...(c || {}) };
  _wasCompact = compact();
  syncPosition();
  fitSoon();
  const nav = $('topbarNav'), bar = $('topbar');
  if (bar && window.MutationObserver) {
    // the surah label, the sign-in button and the timer change their text
    new MutationObserver(fitSoon).observe(bar, { childList: true, subtree: true, characterData: true });
    new MutationObserver(fitSoon).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
  setTimeout(fitSoon, 600);
  refreshPeople();
  // h14: another tab signing in or out changes which apps show
  window.addEventListener('storage', (e) => { if (e.key === 'tehfiz_account_me' || e.key === 'tehfiz_account_token') refreshMenu(); });
}

window.TehfizHeader = {
  init, toggleMenu, openMenu, closeMenu, refreshMenu, toggleView, closeView, gearHtml, openDisplay,
  openGoto, closeGoto, stepPage, goVerse, syncPosition, icon, flash, unflash,
  isOpen: () => menuOpen || viewOpen || gotoOpen,
  fit: fitBar,
  refreshPeople, appSwitcherHtml, appsFor,      // h14
  version: TEHFIZ_HEADER_VERSION,
};
})();
