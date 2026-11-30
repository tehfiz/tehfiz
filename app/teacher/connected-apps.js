/* ═══════════════════════════════════════════════════════════════════════
   connected-apps.js — TehfizConnect — ca1
   Loaded by the teacher app only, from /app/teacher/connected-apps.js?v=ca1.

   Settings → Connected apps: a teacher lets another app (PunchClock, for
   billing) read the TIMES of the lessons they teach, with a key made here.
   The other app never sees student names, codes or what was recited
   (API: /api/profile/connected-apps and /api/connect/*, src/connect.js, 0019).

   - Connect PunchClock makes a key and shows it once, with a copy button.
     Closing that box forgets it; the server keeps only a hash.
   - The list shows each key's label, its first characters, when it was made
     and last used, and Revoke (with a confirm step). Revoked keys stay,
     greyed out.
   - With a live PunchClock key, Invoices shows a one-line note
     (billsElsewhere(), read by invoices.js).

   Owner-only until launch: the tab and the note appear only when /api/me says
   connectedApps (stored with the teacher on this device by the sign-in code).
   The server refuses the routes for anyone else anyway.

   Self-contained: namespace window.TehfizConnect, DOM in #tcaRoot (inside the
   Settings panel #stp-apps), CSS prefix .tca-, storage none.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const TEHFIZ_CONNECT_VERSION = 'ca1';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sync = () => window.TehfizSync || null;

function allowed() {
  try {
    const t = JSON.parse(localStorage.getItem('tehfiz_sync_teacher') || 'null');
    return !!(t && t.connectedApps && t.status === 'active');
  } catch (e) { return false; }
}

let apps = null, loading = false, error = '', busy = false;
let shownKey = null;          // the new key, only while its box is open
let confirmId = null, copied = false;

function dateText(ms) {
  if (!ms) return 'never';
  try { return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); }
  catch (e) { return new Date(ms).toISOString().slice(0, 10); }
}
function liveCount(app) { return (apps || []).filter((a) => !a.revoked_at && (!app || a.app === app)).length; }

async function refresh(then) {
  if (!allowed() || !sync() || !sync().api) { apps = []; syncTab(); return; }
  loading = true; error = ''; render();
  try { apps = ((await sync().api('/api/profile/connected-apps')) || {}).apps || []; }
  catch (e) { error = e.status === 0 ? 'No connection. Try again when you are online.' : 'Could not load connected apps.'; if (!apps) apps = []; }
  loading = false; render(); syncTab();
  if (typeof then === 'function') { try { then(); } catch (e) {} }
}

async function connect() {
  if (busy) return;
  const lab = $('tcaLabel'), label = lab ? lab.value.trim().slice(0, 60) : '';
  busy = true; error = ''; render();
  try {
    const r = await sync().api('/api/profile/connected-apps', { method: 'POST', body: { app: 'punchclock', label: label || 'PunchClock' } });
    shownKey = r.key; copied = false;
    apps = [r.app].concat(apps || []);
  } catch (e) {
    error = e.status === 0 ? 'No connection. Try again when you are online.' : (e.message || 'Could not make a key.');
  }
  busy = false; render();
  const k = $('tcaKey'); if (k) { k.focus(); k.select(); }
}

async function revoke(id) {
  if (busy) return;
  busy = true; error = ''; render();
  try {
    await sync().api('/api/profile/connected-apps/' + encodeURIComponent(id), { method: 'DELETE' });
    const a = (apps || []).find((x) => x.id === id); if (a && !a.revoked_at) a.revoked_at = Date.now();
    confirmId = null;
  } catch (e) {
    error = e.status === 0 ? 'No connection. Try again when you are online.' : 'Could not revoke that key.';
  }
  busy = false; render();
}

async function copyKey() {
  const k = $('tcaKey'); if (!k) return;
  try { await navigator.clipboard.writeText(shownKey); }
  catch (e) { k.focus(); k.select(); try { document.execCommand('copy'); } catch (x) {} }
  copied = true; render();
}

function rowHtml(a) {
  const dead = !!a.revoked_at;
  const name = a.label || (a.app === 'punchclock' ? 'PunchClock' : a.app);
  return '<div class="tca-row' + (dead ? ' dead' : '') + '">' +
    '<div class="tca-row-main"><div class="tca-name">' + esc(name) + ' <span class="tca-pre">tfk_' + esc(a.key_prefix) + '…</span></div>' +
      '<div class="tca-meta">Made ' + esc(dateText(a.created_at)) + ' · last used ' + esc(dateText(a.last_used_at)) +
        (dead ? ' · <b>revoked ' + esc(dateText(a.revoked_at)) + '</b>' : '') + '</div></div>' +
    (dead ? '' : confirmId === a.id
      ? '<div class="tca-confirm"><span>PunchClock stops getting your lesson times.</span>' +
          '<button type="button" class="tca-btn danger" data-tca="revoke-yes" data-id="' + esc(a.id) + '"' + (busy ? ' disabled' : '') + '>Revoke</button>' +
          '<button type="button" class="tca-btn" data-tca="revoke-no">Cancel</button></div>'
      : '<button type="button" class="tca-btn" data-tca="revoke" data-id="' + esc(a.id) + '">Revoke</button>') +
  '</div>';
}

function render() {
  const root = $('tcaRoot');
  if (!root) return;
  if (!allowed()) { root.innerHTML = ''; return; }
  const list = apps || [];
  root.innerHTML =
    '<div class="tca-intro">Let another app read the times of the lessons you teach, for billing. It never sees student names, codes or what was recited.</div>' +
    (shownKey
      ? '<div class="tca-keybox" role="dialog" aria-label="Your new PunchClock key">' +
          '<div class="tca-keyline">Paste this into PunchClock. You won’t see it again.</div>' +
          '<div class="tca-keyrow"><input id="tcaKey" class="tca-key" readonly value="' + esc(shownKey) + '" aria-label="PunchClock key" spellcheck="false">' +
          '<button type="button" class="tca-btn pri" data-tca="copy">' + (copied ? 'Copied' : 'Copy') + '</button></div>' +
          '<button type="button" class="tca-btn" data-tca="done">Done</button></div>'
      : '<div class="tca-new"><input id="tcaLabel" class="tca-label" maxlength="60" placeholder="Label (optional), e.g. Laptop" aria-label="Label for the key">' +
          '<button type="button" class="tca-btn pri" data-tca="connect"' + (busy ? ' disabled' : '') + '>Connect PunchClock</button></div>') +
    (error ? '<div class="tca-err" role="alert">' + esc(error) + '</div>' : '') +
    (loading && !list.length ? '<div class="tca-dim">Loading…</div>'
      : list.length ? '<div class="tca-list">' + list.map(rowHtml).join('') + '</div>'
      : '<div class="tca-dim">No apps connected.</div>');
}

/* The Settings rail button exists only when allowed. */
function syncTab() {
  const b = $('stt-apps');
  if (b) b.style.display = allowed() ? '' : 'none';
}

document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('#tcaRoot [data-tca]');
  if (!b) return;
  const a = b.dataset.tca;
  if (a === 'connect') return connect();
  if (a === 'copy') return copyKey();
  if (a === 'done') { shownKey = null; copied = false; render(); return; }
  if (a === 'revoke') { confirmId = b.dataset.id; render(); return; }
  if (a === 'revoke-no') { confirmId = null; render(); return; }
  if (a === 'revoke-yes') return revoke(b.dataset.id);
});

/* Called by switchSetTab when the tab opens, and when Settings closes (to
   forget a key still on screen). */
function open() { shownKey = null; confirmId = null; refresh(); }
function forget() { shownKey = null; copied = false; confirmId = null; render(); }

function injectCss() {
  if ($('tcaCss')) return;
  const el = document.createElement('style');
  el.id = 'tcaCss';
  el.textContent = `
.tca-intro{font-size:13px;color:var(--ink2);line-height:1.55;margin-bottom:12px;}
.tca-new{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;}
.tca-label{flex:1;min-width:160px;border:.5px solid var(--border2);border-radius:6px;background:var(--parchment2);color:var(--ink);
  padding:7px 9px;font:13px var(--ui-font);}
.tca-btn{min-height:34px;padding:4px 12px;border-radius:6px;border:.5px solid var(--border2);background:var(--parchment);color:var(--ink2);
  font:600 13px var(--ui-font);cursor:pointer;white-space:nowrap;}
.tca-btn.pri{background:var(--ink);color:var(--parchment);border-color:var(--ink);}
.tca-btn.danger{background:#a3302a;color:#fff;border-color:#a3302a;}
.tca-btn:disabled{opacity:.55;cursor:default;}
.tca-keybox{border:1px solid var(--border2);border-left:4px solid var(--gold);border-radius:8px;background:var(--parchment2);
  padding:10px 12px;margin-bottom:12px;display:flex;flex-direction:column;gap:8px;align-items:flex-start;}
.tca-keyline{font-size:13px;font-weight:600;color:var(--ink);}
.tca-keyrow{display:flex;gap:8px;width:100%;}
.tca-key{flex:1;min-width:0;font:12px 'IBM Plex Mono',monospace;border:.5px solid var(--border2);border-radius:6px;background:var(--parchment);
  color:var(--ink);padding:7px 8px;}
.tca-err{font-size:13px;color:#a3302a;margin-bottom:10px;}
.tca-dim{font-size:13px;color:var(--ink3);}
.tca-list{display:flex;flex-direction:column;border-top:.5px solid var(--border);}
.tca-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:9px 0;border-bottom:.5px solid var(--border);}
.tca-row-main{flex:1;min-width:180px;}
.tca-name{font-size:13px;font-weight:600;color:var(--ink);}
.tca-pre{font:400 12px 'IBM Plex Mono',monospace;color:var(--ink3);margin-left:4px;}
.tca-meta{font-size:12px;color:var(--ink3);margin-top:2px;}
.tca-row.dead{opacity:.55;}
.tca-confirm{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:var(--ink2);}
`;
  document.head.appendChild(el);
}

function mount() {
  injectCss();
  syncTab();
  // A key on screen is forgotten as soon as Settings closes.
  const sm = $('settingsModal');
  if (sm && typeof MutationObserver === 'function') {
    new MutationObserver(() => { if (shownKey && !sm.classList.contains('open')) forget(); })
      .observe(sm, { attributes: true, attributeFilter: ['class'] });
  }
  // The teacher record arrives from /api/me a moment after boot.
  window.addEventListener('storage', (e) => { if (e.key === 'tehfiz_sync_teacher') syncTab(); });
  setTimeout(syncTab, 1500); setTimeout(syncTab, 5000);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();

window.TehfizConnect = {
  version: TEHFIZ_CONNECT_VERSION, allowed, open, forget, refresh, syncTab,
  /* A live PunchClock key: Invoices says the teacher bills in PunchClock. */
  billsElsewhere: () => allowed() && liveCount('punchclock') > 0,
  loaded: () => apps !== null,
};
})();
