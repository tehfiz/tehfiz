/* ═══════════════════════════════════════════════════════════════════════════
   tehfiz-sounds.js — TehfizSounds — sd2 (25 Dec 2026)
   sd2 (Emad: the sounds only started a bit later on): the files are fetched when Puzzles opens, not at the first tap;
   a sound that is not ready yet is played up to half a second late instead of dropped.

   The Tehfiz sounds (Emad: the "Study circle" set of the Puzzles promo is the
   go-to for everything): tasbih beads, mushaf pages, a reed pen, water drops
   and a knock on wood. One small file for each cue in /app/shared/sounds/,
   made by make-sounds.py (project files, sounds/).

   play(cue, {vol, rate, delay})   nothing happens when sound is off, before
     the first tap (browsers allow no sound until then) or if a file is missing.
   ready()    the page that plays is on the screen: the files are fetched, if sound is on.
   use(fn)    fn() says whether sound is on; the page that plays keeps the choice.
   With sound off nothing is fetched.
   On an iPhone the silent switch silences these too.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const VERSION = 'sd2', DIR = '/app/shared/sounds/', TAG = '?v=1';
const CUES = ['tap', 'tick', 'right', 'run', 'seal', 'wrong', 'strike', 'page', 'level', 'count', 'best'];
const AC = window.AudioContext || window.webkitAudioContext;
const LATE = 500;                     // ms: a sound that is not ready is still played this much after its moment, not later
let on = () => false, ctx = null;
const got = {}, lead = {};            // cue → AudioBuffer (null: on its way), cue → seconds of near silence it starts with
let wait = [];                        // asked for a moment too early: [{cue, o, at}]
/* Decoding needs no tap when it is done by an offline context, so everything is ready before the first one. */
function decode(b) {
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = O ? new O(1, 1, 44100) : ctx;
  return new Promise((ok, no) => c.decodeAudioData(b, ok, no));
}
function start(buf) {                 // some browsers leave the silence that an MP3 begins with
  const d = buf.getChannelData(0), n = Math.min(d.length, Math.round(buf.sampleRate * 0.08)); let m = 0;
  for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
  for (let i = 0; i < n; i++) if (Math.abs(d[i]) > m * 0.02) return Math.max(0, i / buf.sampleRate - 0.002);
  return 0;
}
function load() {
  CUES.forEach((c) => {
    if (got[c] !== undefined) return;
    got[c] = null;
    fetch(DIR + c + '.mp3' + TAG).then((r) => { if (!r.ok) throw new Error(c); return r.arrayBuffer(); })
      .then(decode).then((b) => { lead[c] = start(b); got[c] = b; late(); }).catch(() => { delete got[c]; });   // offline: asked for again at the next tap
  });
}
function ready() { try { if (AC && on()) load(); } catch (e) { /* no sound here */ } }
function wake() {                     // from a tap or a key: the only moment a browser lets sound start
  if (!AC || !on()) return;
  try { if (!ctx) { ctx = new AC(); ctx.onstatechange = late; } if (ctx.state !== 'running') ctx.resume().then(late).catch(() => 0); load(); } catch (e) { /* no sound here */ }
}
function late() { const l = wait; wait = []; l.forEach((x) => play(x.cue, x.o, x.at)); }
function play(cue, o, at) {
  if (!ctx || !on() || document.hidden || !CUES.includes(cue)) return;
  const q = o || {}, now = performance.now(), due = (at || now) + (q.delay || 0) * 1000;
  if (now > due + LATE) return;
  if (!got[cue] || ctx.state !== 'running') { wait.push({ cue, o, at: at || now }); return; }
  try {
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = got[cue];
    s.playbackRate.value = q.rate || (cue === 'tap' || cue === 'page' ? 0.96 + Math.random() * 0.08 : 1);   // no two beads alike
    g.gain.value = q.vol == null ? 0.8 : q.vol;
    s.connect(g); g.connect(ctx.destination);
    s.start(ctx.currentTime + Math.max(0, due - now) / 1000, lead[cue]);
    played.push(cue); if (played.length > 200) played.shift();
  } catch (e) { /* a sound is never worth an error */ }
}
const played = [];
['pointerdown', 'keydown', 'click'].forEach((t) => window.addEventListener(t, wake, { capture: true, passive: true }));
window.TehfizSounds = { play: (cue, o) => play(cue, o), ready, wake, use: (f) => { on = f; }, cues: CUES.slice(), version: VERSION, _played: played, _ready: () => CUES.filter((c) => got[c]).length };
})();
