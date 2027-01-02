/* ═══════════════════════════════════════════════════════════════════════
   tehfiz-shared.js — s44b
   Loaded by BOTH apps (teacher /app/teacher/, viewer /app/student/) before
   their own scripts, from /app/shared/tehfiz-shared.js?v=<version>.

   What is here: every top-level `function` and `const` that was identical
   (token for token) in the two apps — the tajweed tables and rule helpers,
   mistake types and levels, verse/page/juz arithmetic, ruku tables, strength
   scoring, review charts — plus the theme picker (TehfizTheme).

   What is NOT here: anything the two apps do differently (getType, by design),
   and mutable `let` state, which stays in each app.

   Rules for editing:
   · A change here changes BOTH apps. That is the point; test both.
   · Bump SV below AND the ?v= in both apps' <script>/<link> tags together, or
     browsers keep serving the old copy. vcheck checks they agree.
   · Nothing here may run against the page at load time: this file runs in the
     <head>, before <body> exists. Declarations and pure tables only.
   ═══════════════════════════════════════════════════════════════════════ */
const TEHFIZ_SHARED_VERSION = 's44b';

/* s35 (Emad): a mouse drag that starts inside a window (selecting a code in its
   field, say) and ends outside it is not a click outside. The browser reports
   one all the same, on whatever holds both ends, which is the window's
   backdrop, and the window closed. Such a click is dropped here, before any
   window hears it. A press and release on the backdrop itself still closes. */
(function(){
  let from = null;
  const FIELD = 'input,textarea,select,[contenteditable]';
  window.addEventListener('pointerdown', (e) => { from = e.target; }, true);
  window.addEventListener('click', (e) => {
    const a = from, t = e.target; from = null;
    if (!e.isTrusted || !e.detail || !a || !a.closest || !t || !t.closest || a === t || !t.contains(a)) return;
    if (t.closest('button,a,label,summary,[role="button"]')) return;      // the icon in a button, the text in a label
    if (!a.closest(FIELD) && getComputedStyle(t).position !== 'fixed') return;
    e.stopImmediatePropagation(); e.preventDefault();
  }, true);
})();

/* s34: a mistake belongs to the segment it was logged in (m.segId), when that
   segment still contains its verse. Overlapping ranges (a new lesson heard on
   its own, then again inside the day's Sabqi) used to give every mistake in
   the overlap to whichever segment was created first. Older mistakes have no
   segId and still go by verse, first segment wins. See segForMistake. */

/* s33: TehfizSpread, one page or two side by side (see its block). */
/* s41: IndoPak: pause signs over the ayah circles (mzEndHtml), opening pages, the same word after a change of mushaf
   (mzPlaceWord); View: one row for one page, two pages, continuous. */
/* s32: the clock. Times show 12-hour (5:30 PM) unless Settings → Clock says
   24-hour (17:30). It no longer follows the browser's language, which was why
   a phone set to 12-hour could show 17:30: phones keep their clock setting
   apart from the language, and a web page can't read that setting. Storage
   key 'tehfiz_clock' ('12' | '24'), shared by both apps like the theme.
   Every clock time in both apps goes through tehfizTimeOpts(); the picker is
   TehfizClock, drawn in #clockChoice. Light/dark now starts on Device. */
function tehfizHour12(){ try { return localStorage.getItem('tehfiz_clock') !== '24'; } catch(e) { return true; } }
/* Options for toLocaleTimeString/toLocaleString: the caller's, with the hour
   set the clock's way. 12-hour drops the leading zero (5:30 PM); 24-hour
   keeps it (05:30). */
function tehfizTimeOpts(o, h12){
  const t = h12 == null ? tehfizHour12() : !!h12;
  return Object.assign({}, o || {}, { hour: t ? 'numeric' : '2-digit', minute: '2-digit', hour12: t });
}

/* s16: the surah banner on the mushaf — the calligraphic name (fonts/surah-names
   .woff2, from quran.com) with سورة, and at the sides the number of verses and
   Makki / Madani, as a printed mushaf has it. The plain Arabic name is always in
   the markup too: it shows until the font has loaded (and if it never does),
   and screen readers read it. :root.tz-sn switches to the calligraphy. */
function _arDigits(n){ return String(n).replace(/\d/g, (d)=>'٠١٢٣٤٥٦٧٨٩'[d]); }
function surahBannerInner(n){
  const cal = '\uE000 ' + String.fromCharCode(parseInt('E' + String(n).padStart(3,'0'), 16));
  const mk = SURAH_REVEALED[n-1] === 'k' ? 'مكية' : 'مدنية';
  return '<span class="msl-sn-side r" aria-hidden="true">آياتها ' + _arDigits(AYAH_COUNTS[n-1]) + '</span>' +
    '<span class="msl-surah-name"><span class="sn-txt">' + (AR_NAMES[n-1]||'') + '</span>' +
      '<span class="sn-cal" aria-hidden="true">' + cal + '</span></span>' +
    '<span class="msl-sn-side l" aria-hidden="true">' + mk + '</span>';
}
/* s17: the basmala above each surah — quran.com's calligraphy (fonts/bismillah.svg),
   drawn as a mask so it takes the page's ink colour in light and dark. The plain
   text stays in the markup: it shows until the drawing has loaded (and if it
   never does), and screen readers read it. :root.tz-bsm switches over. */
const BASMALA_TEXT = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';
function basmalaHtml(){
  return '<div class="msl msl-basmala"><span class="msl-basmala-text"><span class="bs-txt">' + BASMALA_TEXT +
    '</span><span class="bs-cal" aria-hidden="true"></span></span></div>';
}
(function(){
  try{
    const im = new Image();
    im.onload = ()=>document.documentElement.classList.add('tz-bsm');
    im.src = '/app/shared/fonts/bismillah.svg';
  }catch(e){}
})();
(function(){
  try{
    if(!document.fonts || !document.fonts.load) return;
    // After the stylesheet (and its @font-face) has been read.
    const go = ()=>document.fonts.load('1em TehfizSurahNames', '\uE001')
      .then((f)=>{ if(f && f.length) document.documentElement.classList.add('tz-sn'); }).catch(()=>{});
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  }catch(e){}
})();

// ── sessionName vs. the legacy `range` key ────────────────────────
// v3 and earlier stored the (optional) session name under `range`, a leftover
// from when that field described the passage covered. Segments own that job
// now, so the key was renamed to `sessionName` in v4.
//
// Migration is deliberately two-sided and not yet finished:
//   READ  — always through sessionNameOf(), which falls back to `range`, so
//           every .qrs ever written keeps working.
//   WRITE — buildSessionObj emits BOTH keys for now. The apps update
//           independently, so a teacher on v4 must not hand a student on an
//           older viewer a file whose label has vanished.
// Drop the `range` mirror only once the viewer in the wild is known to read
// sessionName — until then it is cheap insurance, not dead weight.
function sessionNameOf(s){ return (s && (s.sessionName ?? s.range)) || ''; }

// s16: the names as they are said — ā ī ū for long vowels, ʿ for ʿayn, ʾ for
// hamza (An-Nāziʿāt, Āl ʿImrān). Search is not affected: _normName drops the
// marks, so "naziat", "nazi'at" and "naziaat" still find it. The plain
// spellings these replaced are kept below as SURAH_NAMES_PLAIN.
const SURAH_NAMES = ["Al-Fātihah", "Al-Baqarah", "Āl ʿImrān", "An-Nisāʾ", "Al-Māʾidah", "Al-Anʿām", "Al-Aʿrāf", "Al-Anfāl", "At-Tawbah", "Yūnus", "Hūd", "Yūsuf", "Ar-Raʿd", "Ibrāhīm", "Al-Hijr", "An-Nahl", "Al-Isrāʾ", "Al-Kahf", "Maryam", "Tā-Hā", "Al-Anbiyāʾ", "Al-Hajj", "Al-Muʾminūn", "An-Nūr", "Al-Furqān", "Ash-Shuʿarāʾ", "An-Naml", "Al-Qasas", "Al-ʿAnkabūt", "Ar-Rūm", "Luqmān", "As-Sajdah", "Al-Ahzāb", "Sabaʾ", "Fātir", "Yā-Sīn", "As-Sāffāt", "Sād", "Az-Zumar", "Ghāfir", "Fussilat", "Ash-Shūrā", "Az-Zukhruf", "Ad-Dukhān", "Al-Jāthiyah", "Al-Ahqāf", "Muhammad", "Al-Fath", "Al-Hujurāt", "Qāf", "Adh-Dhāriyāt", "At-Tūr", "An-Najm", "Al-Qamar", "Ar-Rahmān", "Al-Wāqiʿah", "Al-Hadīd", "Al-Mujādilah", "Al-Hashr", "Al-Mumtahanah", "As-Saff", "Al-Jumuʿah", "Al-Munāfiqūn", "At-Taghābun", "At-Talāq", "At-Tahrīm", "Al-Mulk", "Al-Qalam", "Al-Hāqqah", "Al-Maʿārij", "Nūh", "Al-Jinn", "Al-Muzzammil", "Al-Muddaththir", "Al-Qiyāmah", "Al-Insān", "Al-Mursalāt", "An-Nabaʾ", "An-Nāziʿāt", "ʿAbasa", "At-Takwīr", "Al-Infitār", "Al-Mutaffifīn", "Al-Inshiqāq", "Al-Burūj", "At-Tāriq", "Al-Aʿlā", "Al-Ghāshiyah", "Al-Fajr", "Al-Balad", "Ash-Shams", "Al-Layl", "Ad-Duhā", "Ash-Sharh", "At-Tīn", "Al-ʿAlaq", "Al-Qadr", "Al-Bayyinah", "Az-Zalzalah", "Al-ʿĀdiyāt", "Al-Qāriʿah", "At-Takāthur", "Al-ʿAsr", "Al-Humazah", "Al-Fīl", "Quraysh", "Al-Māʿūn", "Al-Kawthar", "Al-Kāfirūn", "An-Nasr", "Al-Masad", "Al-Ikhlās", "Al-Falaq", "An-Nās"];
const SURAH_NAMES_PLAIN = ["Al-Fatihah","Al-Baqarah","Ali 'Imran","An-Nisa","Al-Ma'idah","Al-An'am","Al-A'raf","Al-Anfal","At-Tawbah","Yunus","Hud","Yusuf","Ar-Ra'd","Ibrahim","Al-Hijr","An-Nahl","Al-Isra","Al-Kahf","Maryam","Ta-Ha","Al-Anbiya","Al-Hajj","Al-Mu'minun","An-Nur","Al-Furqan","Ash-Shu'ara","An-Naml","Al-Qasas","Al-'Ankabut","Ar-Rum","Luqman","As-Sajdah","Al-Ahzab","Saba","Fatir","Ya-Sin","As-Saffat","Sad","Az-Zumar","Ghafir","Fussilat","Ash-Shura","Az-Zukhruf","Ad-Dukhan","Al-Jathiyah","Al-Ahqaf","Muhammad","Al-Fath","Al-Hujurat","Qaf","Adh-Dhariyat","At-Tur","An-Najm","Al-Qamar","Ar-Rahman","Al-Waqi'ah","Al-Hadid","Al-Mujadila","Al-Hashr","Al-Mumtahanah","As-Saf","Al-Jumu'ah","Al-Munafiqun","At-Taghabun","At-Talaq","At-Tahrim","Al-Mulk","Al-Qalam","Al-Haqqah","Al-Ma'arij","Nuh","Al-Jinn","Al-Muzzammil","Al-Muddaththir","Al-Qiyamah","Al-Insan","Al-Mursalat","An-Naba","An-Nazi'at","'Abasa","At-Takwir","Al-Infitar","Al-Mutaffifin","Al-Inshiqaq","Al-Buruj","At-Tariq","Al-A'la","Al-Ghashiyah","Al-Fajr","Al-Balad","Ash-Shams","Al-Layl","Ad-Duha","Ash-Sharh","At-Tin","Al-'Alaq","Al-Qadr","Al-Bayyinah","Az-Zalzalah","Al-'Adiyat","Al-Qari'ah","At-Takathur","Al-'Asr","Al-Humazah","Al-Fil","Quraysh","Al-Ma'un","Al-Kawthar","Al-Kafirun","An-Nasr","Al-Masad","Al-Ikhlas","Al-Falaq","An-Nas"];
// s16: where each surah was revealed (k Makkah, d Madinah), from quran.com.
const SURAH_REVEALED = 'kddddkkddkkkdkkkkkkkkdkdkkkkkkkkdkkkkkkkkkkkkkdddkkkkkdkddddddddddkkkkkkkkkdkkkkkkkkkkkkkkkkkkkkkddkkkkkkkkkkdkkkk';

const AR_NAMES = ["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"];

// Ayahs per surah, Hafs/Kufan numbering. 114 entries summing to 6236 —
// asserted below, because a silent corruption here (this table previously
// held 125 entries with wrong values from surah 78 on) breaks the position
// readout, the jump tool's max validation, and all segment verse maths.
const AYAH_COUNTS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];

const JUZ_PAGES = [1,22,42,62,82,102,122,142,162,182,202,222,242,262,282,302,322,342,362,382,402,422,442,462,482,502,522,542,562,582];

// ═══════════════════════════════════════════════════════════════════
// MISTAKE TYPES — curated library + teacher-editable active list
// ═══════════════════════════════════════════════════════════════════
// Stable ids that never change meaning once assigned: sessions reference
// types by id, so enabling/disabling/reordering must never silently repoint
// an existing id at a different type — that's why these aren't m1-m6 anymore;
// a positional scheme breaks the moment the list becomes variable-length.
// "other" is a special always-on catch-all: not part of the curated library,
// not counted against the per-category cap, always shown regardless of
// which category tab is active.
const MISTAKE_TYPE_LIBRARY = [
  {id:'hesitation',      label:'Hesitation', category:'tehfiz'},
  {id:'wrong-word',      label:'Wrong word', category:'tehfiz'},
  {id:'skipped',         label:'Skipped',    category:'tehfiz'},
  {id:'added-word',      label:'Added word', category:'tehfiz'},
  {id:'word-order',      label:'Word order', category:'tehfiz'},
  {id:'harakaat',        label:'Wrong harakah', category:'tehfiz'},
  {id:'makhraj',         label:'Makhraj',    category:'tajweed'},
  {id:'tajweed-general', label:'Tajweed',    category:'tajweed'},
  {id:'madd',            label:'Madd',       category:'tajweed'},
  {id:'ghunnah',         label:'Ghunnah',    category:'tajweed'},
  {id:'qalqalah',        label:'Qalqalah',   category:'tajweed'},
];

const MISTAKE_TYPE_OTHER = {id:'other', label:'Other', category:'other', color:'', bgColor:'var(--parchment3)', borderColor:'var(--border2)'};

// Frozen definitions for the old m1-m6 scheme — kept ONLY so mistakes from
// sessions saved before this feature existed (with no embedded typeConfig at
// all) still resolve to something sensible. Never shown in the active list.
const LEGACY_TYPE_FALLBACK = {
  m1:{id:'m1', label:'Hesitation', category:'tehfiz',  color:'var(--amber)', bgColor:'var(--amber-bg)', borderColor:'var(--amber)'},
  m2:{id:'m2', label:'Wrong word', category:'tehfiz',  color:'var(--red)',   bgColor:'var(--red-bg)',   borderColor:'var(--red)'},
  m3:{id:'m3', label:'Skipped',    category:'tehfiz',  color:'var(--coral)', bgColor:'var(--coral-bg)', borderColor:'var(--coral)'},
  m4:{id:'m4', label:'Makhraj',    category:'tajweed', color:'var(--purple)',bgColor:'var(--purple-bg)',borderColor:'var(--purple)'},
  m5:{id:'m5', label:'Tajweed',    category:'tajweed', color:'var(--teal)',  bgColor:'var(--teal-bg)',  borderColor:'var(--teal)'},
  m6:{id:'m6', label:'Other',      category:'other',   color:'',             bgColor:'var(--parchment3)',borderColor:'var(--border2)'},
};

const CORRECTION_TYPES = [
  {id:'c0', label:'Lvl 0 · None',           shortLabel:'Lvl 0', cssClass:'c0'},   // s11: "None", as on the level buttons; the guides explain it
  {id:'c1', label:'Lvl 1 · Repeat',          shortLabel:'Lvl 1', cssClass:'c1'},
  {id:'c2', label:'Lvl 2 · Hint',            shortLabel:'Lvl 2', cssClass:'c2'},
  {id:'c3', label:'Lvl 3 · Taught',          shortLabel:'Lvl 3', cssClass:'c3'},
  {id:'c4', label:'◌ Other',                 shortLabel:'Other', cssClass:'c4'},
];

// Migration map — translates old .qrs IDs (pre-dating even the m1-m6 scheme)
// straight to the new stable ids, so very old files benefit from whatever the
// live catalog looks like now rather than being stuck on frozen legacy labels.
const ID_MIGRATION = {
  pause:'hesitation', error:'wrong-word', skip:'skipped',
  makhraj:'makhraj', tajweed:'tajweed-general', other:'other',
  self:'c1', prompted:'c2', teacher:'c3'
};

function getCorr(id)  { return CORRECTION_TYPES.find(c=>c.id===id) || CORRECTION_TYPES[0]; }

function migrateId(id){ return ID_MIGRATION[id] || id; }

function migrateMistakes(mistakes){
  return (mistakes||[]).map(m=>({...m, type:migrateId(m.type), correction:migrateId(m.correction)}));
}

// Resolve a full type object (id/label/color/bgColor) from a session's
// embedded typeConfig first, falling back to the live global catalog — a
// session's own snapshot always wins so historical data keeps displaying
// exactly as it was logged, even after the live catalog changes later.
// `category` only started being serialised into a session's typeConfig at
// v4_252 / v1_129. Every earlier session therefore has entries that match by
// id and then answer `undefined` when asked which category they belong to —
// and resolveType returned them bare, so isTajweedMistake() was false for
// every tajweed mistake in every historical session. Call sites that passed
// NO cfg resolved correctly through the library, so correctness depended on
// whether a cfg happened to be threaded: the opposite of a safe default.
//
// Fill only the gap, per DESIGN_tajweed_split.md §2.2:
//   standard ids  -> the curated library, exact
//   legacy m1-m6  -> LEGACY_TYPE_FALLBACK, exact
//   custom ids    -> 'other', never 'tehfiz'. The category lived only in that
//                    teacher's local catalog and is genuinely gone; guessing
//                    'tehfiz' would fold someone's custom tajweed type into
//                    the hifz score and change a stored number silently.
function _backfillCategory(id){
  const mid = migrateId(id);
  const lib = MISTAKE_TYPE_LIBRARY.find(t => t.id === mid);
  if(lib) return lib.category;
  const leg = LEGACY_TYPE_FALLBACK[mid];
  if(leg && leg.category) return leg.category;
  return 'other';
}

function resolveType(cfg, id){
  if(cfg?.mistakeTypes){
    const t=cfg.mistakeTypes.find(x=>x.id===id);
    // Only ever ADDS a missing category. Label, colour and everything else the
    // session recorded still win, so historical data displays as it was logged.
    if(t) return t.category ? t : {...t, category:_backfillCategory(id)};
  }
  return getType(id);
}

// Resolve labels from a session's embedded typeConfig, falling back to global defaults
function typeLabelFor(cfg, id){ return resolveType(cfg, id).label; }

/* The levels are fixed, not teacher-editable (a custom "Other" label rides on
   the mistake as m.corrLabel), so a known level always takes today's wording.
   Saved sessions carry a snapshot of the labels, and reading it kept sessions
   from before s11 saying "Lvl 0 · No intervention". The snapshot is still the
   fallback for an id this build does not know. */
function corrLabelFor(cfg, id){
  const live = CORRECTION_TYPES.find(c=>c.id===id);
  if(live) return live.label;
  if(cfg?.correctionTypes){const c=cfg.correctionTypes.find(c=>c.id===id);if(c)return c.label;}
  return getCorr(id).label;
}

// Use per-mistake overrides (from "Other" text inputs) if present
function mTypeLabel(m, cfg){ return m.typeLabel || typeLabelFor(cfg||m.typeConfig||null, m.type); }

function mCorrLabel(m, cfg){ return m.corrLabel || corrLabelFor(cfg||m.typeConfig||null, m.correction); }

function typeLabel(id){return getType(id).label;}

// Inline-style fragments for a mistake type's color. Types are now a
// variable, teacher-editable list rather than a fixed set with hardcoded
// per-id CSS rules, so color is applied per-instance from the resolved type
// (live or from a session's own embedded config) instead of through a CSS class.
/* s11: mistake types carry no colour. Colour belongs to the intervention
   level, a scale that rises in urgency; type colours were arbitrary, half of
   them sat on that same green→red ramp (a red "Wrong word" on a red Lvl 3
   read as one signal), and they were dealt out by list position, so they
   repeated and changed when a teacher reordered types. What a type still
   shows is its CATEGORY, in ink: Hifz outlined, Tajweed solid, Other dashed.
   t.color / t.bgColor stay in the data (saved sessions carry them) but
   nothing draws them any more. */
function typeCategory(cfg, id){
  const t = resolveType(cfg, id);
  return t.id==='other' ? 'other' : (t.category==='tajweed' ? 'tajweed' : 'hifz');
}
function typeBadgeStyle(cfg, id){
  const c = typeCategory(cfg, id);
  return c==='tajweed' ? `background:var(--ink);color:var(--parchment);box-shadow:inset 0 0 0 1.5px var(--ink);`
       : c==='other'   ? `background:transparent;color:var(--ink2);box-shadow:inset 0 0 0 1.5px var(--border2);`
       :                 `background:transparent;color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--ink);`;
}
// A chart bar or legend dot for a type: Tajweed solid ink, Hifz a lighter ink.
function typeFill(cfg, id){
  const c = typeCategory(cfg, id);
  return c==='tajweed' ? 'var(--ink)' : c==='other' ? 'var(--parchment3)' : 'var(--ink3)';
}
// A marked word, coloured the way its card is: the level colour, solid; a
// Tajweed mark dashed in the Tajweed colour (solid when the rule was ADDED).
function levelWordStyle(m, cfg){
  const sv = sevForMistake(m, cfg);
  const st = isTajweedMistake(m, cfg) && !isAddedTajweed(m) ? 'dashed' : 'solid';
  return `color:${sv.color};border-bottom:2px ${st} ${sv.color};`;
}
/* A tajweed rule the student ADDED (lengthened where there is no madd, a
   bounce on a non-qalqalah letter…) rather than left out or got wrong. Saved
   as an `add_*` rule id in the subrule. */
function isAddedTajweed(m){
  const r = m && m.subrule && m.subrule.rule;
  return typeof r === 'string' && r.indexOf('add_') === 0;
}

const corrClass2    = Object.fromEntries(CORRECTION_TYPES.map(c=>[c.id, c.cssClass]));

// ═══════════════════════════════════════════════════════════════════
// DOMAIN HELPERS — pure
// ───────────────────────────────────────────────────────────────────
// Nothing below touches the DOM or mutable app state: every function is a
// pure function of session/mistake data. Keep it that way. If the app is
// later split front/back, this block lifts out as a shared module verbatim
// and can render reports server-side without a browser.
// ═══════════════════════════════════════════════════════════════════

// Single source of truth for how an intervention level presents itself.
// Previously these three facets were four separate literal maps scattered
// across the review builder and the mistakes list, which drifted apart.
const SEVERITY = {
  c0:{cls:'sev-0',     color:'var(--green)',       bg:'var(--green-bg)'},
  c1:{cls:'sev-1',     color:'var(--lvl1-yellow)', bg:'var(--lvl1-yellow-bg)'},
  c2:{cls:'sev-2',     color:'var(--lvl2-orange)', bg:'var(--lvl2-orange-bg)'},
  c3:{cls:'sev-3',     color:'var(--red)',         bg:'var(--red-bg)'},
  c4:{cls:'sev-other', color:'var(--ink3)',        bg:'var(--parchment2)'},
  /* Not a level. Tajweed mistakes carry correction === null because
     intervention does not apply to them, and rendering that as sev-0 said
     "no intervention needed" — a positive claim the teacher never made. */
  tajweed:{cls:'sev-tajweed', color:'var(--tajweed)', bg:'var(--tajweed-bg)'},
};

// Unrecorded/absent correction reads as "no intervention" — matches how the
// tallies below bucket a missing correction.
function sev(corr){ return SEVERITY[corr] || SEVERITY.c0; }

// Count mistakes per intervention level. `c0` deliberately absorbs mistakes
// with no correction recorded at all.
// Intervention levels, for the "how much help was needed" breakdown.
//
// Tajweed mistakes are held out entirely. They carry correction === null
// because intervention does not apply to them, and the old `|| !m.correction`
// swept them into c0 — so a page of tajweed marks read as a page the student
// had recovered from unaided, which is the precise claim the null exists to
// avoid. They are returned as their own count rather than dropped, so the parts
// still add up to the whole.
//
// A LEGACY hifz mistake with no correction stored is still c0: that is a real
// gap in old data, not a tajweed mark.
function corrTally(mistakes){
  const ml = mistakes || [];
  const tj = ml.filter(m => isTajweedMistake(m));
  const hz = ml.filter(m => !isTajweedMistake(m));
  const n = id => hz.filter(m=>m.correction===id).length;
  return {
    total: ml.length,
    scored: hz.length,
    tajweed: tj.length,
    c0: hz.filter(m=>m.correction==='c0' || !m.correction).length,
    c1: n('c1'), c2: n('c2'), c3: n('c3'), c4: n('c4'),
  };
}

// Count spot-test outcomes. `none` = generated but never assessed.
function spotTally(spots){
  const sp = spots || [];
  const n = o => sp.filter(x=>x.outcome===o).length;
  return {
    total: sp.length,
    pass: n('pass'), partial: n('partial'), fail: n('fail'),
    none: sp.filter(x=>!x.outcome).length,
  };
}

// ── SESSION SEGMENTS ──────────────────────────────────────────────
// A session covers one or more continuous passages ("segments"), each tagged
// with what kind of revision it was. Ids are FIXED; only labels vary, so a
// teacher switching presets never rewrites what past sessions meant. Every
// segment carries a type — 'unassigned' is a real value, not a null — which
// keeps the analytics free of null branches and gives legacy files a sane home.
const SESSION_TYPE_PRESETS = {
  plain:       [{id:'unassigned',label:'Unassigned'},{id:'new',label:'New'},{id:'recent',label:'Recent'},{id:'old',label:'Old'}],
  traditional: [{id:'unassigned',label:'Unassigned'},{id:'new',label:'Sabaq'},{id:'recent',label:'Sabqi'},{id:'old',label:'Manzil'}],
};

// Absolute verse index (1..6236) so ranges can be measured across surah and
// juz boundaries with pure arithmetic — no API call, works offline.
const VERSE_CUM = (()=>{ const c=[0]; for(let i=0;i<AYAH_COUNTS.length;i++) c.push(c[i]+AYAH_COUNTS[i]); return c; })();

function absVerse(surah, ayah){ return (VERSE_CUM[surah-1]||0) + (ayah||0); }

function keyAbs(key){ if(!key) return null; const[s,a]=key.split(':').map(Number); return absVerse(s,a); }

function keyValid(key){ const n=keyAbs(key); return Number.isFinite(n) && n>0; }

// Verses spanned, inclusive. Null until both ends are known.
function segVerseCount(sg){
  if(!sg || !keyValid(sg.startKey) || !keyValid(sg.endKey)) return null;
  return Math.abs(keyAbs(sg.endKey) - keyAbs(sg.startKey)) + 1;
}

// A segment marked back-to-front is a teacher marking the end first, not an
// error — store the envelope so downstream code never sees a reversed span.
function segOrdered(sg){
  if(!keyValid(sg.startKey) || !keyValid(sg.endKey)) return sg;
  if(keyAbs(sg.startKey) <= keyAbs(sg.endKey)) return sg;
  return {...sg, startKey:sg.endKey, endKey:sg.startKey, startSrc:sg.endSrc, endSrc:sg.startSrc};
}

// Which segment does a verse belong to? First match wins, in creation order —
// overlapping segments are allowed and simply resolve to the earlier one.
function segForVerse(segs, surah, ayah){
  const v = absVerse(surah, ayah);
  for(const raw of (segs||[])){
    const sg = segOrdered(raw);
    if(!keyValid(sg.startKey) || !keyValid(sg.endKey)) continue;
    if(v >= keyAbs(sg.startKey) && v <= keyAbs(sg.endKey)) return raw;
  }
  return null;
}

// s34: the segment a mistake counts in. Its own segment (m.segId, the one
// active when it was logged, or chosen in Edit) while that segment still
// contains the verse; otherwise by verse as segForVerse does.
function segForMistake(segs, m){
  if(!m) return null;
  if(m.segId != null){
    const own = (segs||[]).find(s=>s.id===m.segId);
    if(own){
      const sg = segOrdered(own);
      if(keyValid(sg.startKey) && keyValid(sg.endKey)){
        const v = absVerse(m.surah, m.ayah);
        if(v >= keyAbs(sg.startKey) && v <= keyAbs(sg.endKey)) return own;
      }
    }
  }
  return segForVerse(segs, m.surah, m.ayah);
}

// ── RANGE INPUT: units in, verse keys out ─────────────────────────
// Verse keys are the ONLY stored representation of a range. Juz / page / surah
// are input conveniences — a teacher shouldn't type "2:142" to mean "Juz 5" —
// so they're translated the moment they're entered and never persisted as such.
// Everything downstream (segments, spot generation, the gutter, analytics) sees
// verse keys and needs to know nothing about how they were typed.

// Inverse of absVerse(): absolute index → {surah, ayah}
function verseFromAbs(n){
  if(!Number.isFinite(n)) return null;
  n = Math.max(1, Math.min(6236, n));
  let lo=0, hi=113;
  while(lo<hi){ const mid=(lo+hi+1)>>1; if(VERSE_CUM[mid] < n) lo=mid; else hi=mid-1; }
  return {surah: lo+1, ayah: n - VERSE_CUM[lo]};
}

function keyFromAbs(n){ const v=verseFromAbs(n); return v?`${v.surah}:${v.ayah}`:null; }

// Loose match for surah names: case-insensitive and punctuation-blind, so
// "alkahf", "Al-Kahf" and "kahf" all resolve. Names carry apostrophes, hyphens
// and inconsistent transliteration, so exact matching is useless here.
// s16: marks over Latin letters go first (ā → a), so the names with long
// vowels search exactly as the plain ones did.
function _normName(x){ return String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]/g,''); }

function surahMatches(query, limit){
  const q=_normName(query);
  const all=SURAH_NAMES.map((n,i)=>({num:i+1, name:n}));
  if(!q) return all.slice(0, limit||114);
  const alias=SURAH_ALIASES[q];
  const starts=[], contains=[];
  const seen=new Set();
  // Range + typeof guard: _normName('constructor') is a live key on
  // Object.prototype, and the bare lookup used to hand back the Object
  // constructor as if it were a surah number.
  const push=(arr,num)=>{ if(typeof num!=='number'||num<1||num>114||seen.has(num)) return;
    seen.add(num); arr.push({num, name:SURAH_NAMES[num-1]}); };
  push(starts, alias);
  // s15: a name typed in full — the surah's own name without "Al-", or one of
  // its other names — comes first ("alaq" is Al-'Alaq before At-Talaq).
  const K=_surahKeys(), q0=q.replace(/^the(?=[a-z]{3})/,'');
  K.forEach((k,i)=>{ if(k.core===q||k.alt.includes(q)||k.alt.includes(q0)) push(starts,i+1); });
  all.forEach(x=>{
    if(seen.has(x.num)) return;
    const n=_normName(x.name);
    if(String(x.num)===q.replace(/\D/g,'') && q.replace(/\D/g,'')) push(starts,x.num);
    else if(n.startsWith(q)) push(starts,x.num);
    else if(n.includes(q)) push(contains,x.num);
  });
  // Aliases used to match only in FULL, so typing one walked through a dead
  // zone: "yas" found Ya-Sin by name, then "yase" and "yasee" matched neither
  // the canonical name nor the key "yaseen" and the list read "No match"
  // mid-word — which looks broken enough that you stop typing. Prefix-match the
  // keys as well. Appended last and de-duped through `seen`, so this is strictly
  // additive: it never reorders anything the old ranking already produced.
  const aliasPre=[];
  for(const k in SURAH_ALIASES){ if(k.startsWith(q)) push(aliasPre, SURAH_ALIASES[k]); }
  // s15: other names (Arabic script, English meaning, the names used in South
  // Asia — Tabarak, Amma, Bani Israil, Ha Mim Sajdah …) and, last, spelling
  // that SOUNDS the same (toor → At-Tur, rehman → Ar-Rahman, mudassir →
  // Al-Muddaththir): both sides reduced to a consonant skeleton. Still
  // appended after everything above, so earlier rankings do not move.
  const alt=[], fz=[], fz2=[];
  const qa=_arNorm(String(query||'')).replace(/\s+/g,'');
  if(/[؀-ۿ]/.test(qa)){
    K.forEach((k,i)=>{ if(k.ar.startsWith(qa)||(qa.length>=2&&k.ar.includes(qa))) push(alt,i+1); });
    return [...starts, ...contains, ...aliasPre, ...alt].slice(0, limit||114);
  }
  const q2=q0.replace(_ART_RE,'');
  if(q.length>=2) K.forEach((k,i)=>{ if(k.alt.some(a=>a.startsWith(q)||a.startsWith(q0)||(q2!==q&&a.startsWith(q2)))) push(alt,i+1); });
  if(q.length>=3 && /[a-z]/.test(q)){
    const s1=_surahSkel(q), s2=_surahSkel(q2);
    K.forEach((k,i)=>{ if(k.sk.has(s1)||k.sk.has(s2)) push(fz,i+1); });
    if(s2.length>=2) K.forEach((k,i)=>{ for(const x of k.sk) if(x.startsWith(s2)||x.startsWith(s1)){ push(fz2,i+1); break; } });
  }
  return [...starts, ...contains, ...aliasPre, ...alt, ...fz, ...fz2].slice(0, limit||114);
}

// s15: "Al-", "An-", "Ash-" … at the start of a typed name.
const _ART_RE=/^(al|an|ar|as|at|ash|ad|adh|az|ath|aal|el)(?=[a-z]{3})/;
// Arabic as typed: no harakat or tatweel, one alef, ة as ه, ى as ي, no ال.
function _arNorm(x){
  return String(x||'').replace(/[ً-ٰٟـ]/g,'').replace(/[أإآٱ]/g,'ا')
    .replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/^ال/,'');
}
/* The consonants of a name as it sounds, so spellings that differ only in
   vowels, doubled letters or the usual letter swaps meet:
     kh→x  gh→g  sh→$  th→s (ث, "mudassir")  dh, zh, z→d ("zuha", "zariyat")
     ph→f  q, c→k ("kahaf")  vowels and w/y dropped ("toor", "yaseen")
     doubled letters once ("muzzammil")  a final h dropped ("baqara/baqarah") */
function _surahSkel(x){
  let s=String(x||'').toLowerCase().replace(/[^a-z]/g,'');
  s=s.replace(/kh/g,'x').replace(/gh/g,'g').replace(/sh/g,'$').replace(/th/g,'s').replace(/dh|zh/g,'d').replace(/ph/g,'f');
  s=s.replace(/[qc]/g,'k').replace(/z/g,'d').replace(/[aeiouwy]/g,'').replace(/(.)\1+/g,'$1');
  if(s.length>2) s=s.replace(/h$/,'');
  return s;
}
// Built on first search (not at load): for each surah its other names, its
// Arabic name and the skeletons of all its Latin names.
let _surahKeyCache=null;
function _surahKeys(){
  if(_surahKeyCache) return _surahKeyCache;
  _surahKeyCache=SURAH_NAMES.map((nm,i)=>{
    const plain=SURAH_NAMES_PLAIN[i];
    const latin=[nm, nm.replace(/^[A-Za-z]{1,3}-/,''), plain, plain.replace(/^[A-Za-z]{1,3}-/,'')].concat(SURAH_ALT[i]||[]);
    const sk=new Set();
    latin.forEach(x=>{ const n=_normName(x); if(n){ sk.add(_surahSkel(n)); sk.add(_surahSkel(n.replace(_ART_RE,''))); } });
    sk.delete('');
    return { alt:(SURAH_ALT[i]||[]).map(x=>_normName(x).replace(/^the/,'')).filter(Boolean)
                .concat((SURAH_ALT[i]||[]).map(x=>_normName(x))),
             ar:_arNorm(SURAH_AR[i]||''), core:_normName(nm.replace(/^[A-Za-z]{1,3}-/,'')), sk };
  });
  return _surahKeyCache;
}

// Transliteration varies wildly; these are the spellings people actually type
// that no substring match on the canonical list would ever catch.
const SURAH_ALIASES = {
  // Null prototype. Without it, _normName('constructor') is a real inherited
  // key, so SURAH_ALIASES[q] hands back the Object constructor as though it
  // were a surah number — resolveSurahToken() passed that straight into
  // parseRangeInput(). Fixing it here covers every lookup site at once,
  // including any added later, rather than guarding each one.
  __proto__: null,
  yaseen:36, yasin:36, yasseen:36, taha:20, tahaa:20, fatiha:1, fateha:1,
  baqara:2, baqarah:2, imran:3, nisa:4, maida:5, anam:6, araf:7, kahaf:18,
  rahman:55, arrahman:55, waqia:56, waqiah:56, mulk:67, tabarak:67,
  naba:78, amma:78, ikhlas:112, falak:113, falaq:113, nas:114, ikhlaas:112,
  jumua:62, jumuah:62, kafirun:109, kaafiroon:109, dhuha:93, duha:93,
};

// s15: other names for each surah, index 0 = Al-Fatihah: the English meaning
// (from quran.com) first, then the names and spellings people use — in South
// Asia especially. surahMatches() searches them; plain data, nothing runs.
const SURAH_ALT = [
  ["Opener", "Fatiha", "Fateha", "Faatiha", "Alhamd", "Al-Hamd", "Umm al-Kitab", "Ummul Kitab", "Umm ul Quran", "Sab'ul Mathani", "Opening"],
  ["Cow", "Baqara", "Bakara", "Bakarah", "Baqrah"],
  ["Family of Imran", "Aal Imran", "Aal-e-Imran", "Ale Imran", "Al Imran", "Imran"],
  ["Women", "Nisa", "Nisaa", "Nissa"],
  ["Table Spread", "Maida", "Maaida", "Maidah", "Mayida"],
  ["Cattle", "Anam", "Anaam", "Inam"],
  ["Heights", "Araf", "Aaraf", "A'raaf"],
  ["Spoils of War", "Anfal", "Anfaal"],
  ["Repentance", "Tawba", "Taubah", "Tauba", "Tobah", "Bara'ah", "Baraah", "Bara'at", "Baraat"],
  ["Jonah", "Younus", "Yoonus", "Younis"],
  ["Hud", "Hood"],
  ["Joseph", "Yousuf", "Yousaf", "Yusaf"],
  ["Thunder", "Rad", "Raad", "Ra'd"],
  ["Abraham", "Ebrahim", "Ibraheem"],
  ["Rocky Tract", "Hijar"],
  ["Bee", "Nahal"],
  ["Night Journey", "Bani Israil", "Bani Israel", "Bani Isra'il", "Israa", "Isra"],
  ["Cave", "Kahaf", "Kehf", "Kahf"],
  ["Mary", "Mariam", "Maryum"],
  ["Ta-Ha", "Taha", "Ta Ha", "Tahaa"],
  ["Prophets", "Ambiya", "Anbiyaa", "Ambiyaa"],
  ["Pilgrimage", "Haj"],
  ["Believers", "Muminun", "Mominoon", "Muminoon", "Mu'minoon"],
  ["Light", "Noor", "Nour"],
  ["Criterion", "Furqaan", "Furkan"],
  ["Poets", "Shuara", "Shu'araa", "Shoara"],
  ["Ant", "Namal", "Namil"],
  ["Stories", "Qasas", "Kasas", "Qisas"],
  ["Spider", "Ankaboot", "Ankabut", "Ankabuut"],
  ["Romans", "Room", "Roum"],
  ["Luqman", "Lukman", "Luqmaan"],
  ["Prostration", "Sajda", "Sajdah", "Alif Lam Mim Sajdah"],
  ["Combined Forces", "Ahzaab"],
  ["Sheba", "Sabaa"],
  ["Originator", "Faatir", "Malaika", "Malaikah", "Mala'ikah"],
  ["Ya Sin", "Yaseen", "Yasin", "Yasseen", "Ya Seen", "Yaa Seen"],
  ["Those who set the Ranks", "Saaffat", "Saffaat"],
  ["Letter \"Saad\"", "Saad", "Swad", "Suad", "Sawad"],
  ["Troops", "Zumur", "Zummar"],
  ["Forgiver", "Ghaafir", "Mumin", "Momin", "Al-Mu'min"],
  ["Explained in Detail", "Fussilat", "Fusilat", "Ha Mim Sajdah", "Hameem Sajdah", "Haa Meem Sajdah", "Hamim Sajdah"],
  ["Consultation", "Shoora", "Shoura"],
  ["Ornaments of Gold", "Zukhruf", "Zukhrof"],
  ["Smoke", "Dukhaan", "Dukhan"],
  ["Crouching", "Jasiya", "Jasiyah", "Jathiya", "Jaasiya"],
  ["Wind-Curved Sandhills", "Ahqaaf", "Ahkaf"],
  ["Muhammad", "Qital", "Qitaal"],
  ["Victory", "Fatah", "Fateh"],
  ["Rooms", "Hujraat", "Hujuraat"],
  ["Letter \"Qaf\"", "Qaaf"],
  ["Winnowing Winds", "Zariyat", "Zaariyat", "Dhariyaat", "Zariyaat"],
  ["Mount", "Toor", "Tuur", "Tour"],
  ["Star", "Najam"],
  ["Moon", "Qamr", "Kamar"],
  ["Beneficent", "Rehman", "Rahmaan", "Rehmaan"],
  ["Inevitable", "Waqia", "Waqiya", "Waaqiah", "Waqiyah"],
  ["Iron", "Hadeed"],
  ["Pleading Woman", "Mujadilah", "Mujaadila", "Mujadalah"],
  ["Exile", "Hasr"],
  ["She that is to be examined", "Mumtahina", "Mumtahinah", "Mumtahanah"],
  ["Ranks", "Saf", "Saff", "Saaf"],
  ["Congregation, Friday", "Juma", "Jumah", "Jumuah", "Jumu'a"],
  ["Hypocrites", "Munafiqoon", "Munaafiqun"],
  ["Mutual Disillusion", "Taghaabun"],
  ["Divorce", "Talaaq"],
  ["Prohibition", "Tahreem", "Tehreem"],
  ["Sovereignty", "Tabarak", "Tabarakallazi", "Tabaarak"],
  ["Pen", "Nun", "Noon"],
  ["Reality", "Haaqqah", "Haqqa", "Al-Haaqqa"],
  ["Ascending Stairways", "Maarij", "Ma'aarij", "Maaarij"],
  ["Noah", "Nooh"],
  ["Jinn", "Jin"],
  ["Enshrouded One", "Muzammil", "Muzzamil", "Muzamil"],
  ["Cloaked One", "Muddathir", "Mudassir", "Muddassir", "Mudathir", "Muddaththir"],
  ["Resurrection", "Qiyama", "Qayamah", "Qiyamat", "Qayamat"],
  ["Man", "Dahr", "Insaan", "Hal Ata"],
  ["Emissaries", "Mursalaat"],
  ["Tidings", "Amma", "Nabaa", "Naba'", "Amma Yatasaaloon"],
  ["Those who drag forth", "Naziat", "Naziaat", "Nazi'at"],
  ["He Frowned", "Abasa", "Abas"],
  ["Overthrowing", "Takweer", "Takwir"],
  ["Cleaving", "Infitaar"],
  ["Defrauding", "Mutaffifeen", "Mutaffifin", "Tatfif", "Tatfeef"],
  ["Sundering", "Inshiqaaq"],
  ["Mansions of the Stars", "Burooj", "Buruuj"],
  ["Nightcommer", "Taariq"],
  ["Most High", "Aala", "A'la", "Ala", "Sabbihisma"],
  ["Overwhelming", "Ghashiya", "Ghaashiyah"],
  ["Dawn", "Fajar"],
  ["City", "Balad"],
  ["Sun", "Shams"],
  ["Night", "Lail", "Lael", "Leyl"],
  ["Morning Hours", "Duha", "Zuha", "Dhuha", "Zoha", "Doha"],
  ["Relief", "Inshirah", "Alam Nashrah", "Sharah", "Nashrah"],
  ["Fig", "Teen", "Tin", "Wat Teen"],
  ["Clot", "Iqra", "Iqraa", "Alaq", "Alak"],
  ["Power", "Qadar", "Kadr", "Inna Anzalna"],
  ["Clear Proof", "Bayyina", "Bayinah", "Lam Yakun", "Lam Yakunillazeena"],
  ["Earthquake", "Zilzal", "Zilzaal", "Zalzala", "Zalzalah", "Izaa Zulzilat"],
  ["Courser", "Aadiyat", "Adiyaat", "Aadiyaat"],
  ["Calamity", "Qaria", "Qaariah", "Al-Qaaria"],
  ["Rivalry in world increase", "Takasur", "Takaathur", "Alhakumut Takathur"],
  ["Declining Day", "Asar", "Wal Asr"],
  ["Traducer", "Humaza", "Humazah", "Wailul"],
  ["Elephant", "Feel", "Fil", "Alam Tara"],
  ["Quraysh", "Quraish", "Qureish", "Li Ilaf"],
  ["Small kindnesses", "Maun", "Maoon", "Ma'oon", "Araayta", "Ara'ayta"],
  ["Abundance", "Kausar", "Kauthar", "Kosar", "Kawsar", "Inna Aataina"],
  ["Disbelievers", "Kafiroon", "Kaafiroon", "Kafirun", "Qul Ya Ayyuhal Kafirun"],
  ["Divine Support", "Nasar", "Iza Ja'a"],
  ["Palm Fiber", "Lahab", "Tabbat", "Tabbat Yada", "Masad"],
  ["Sincerity", "Ikhlas", "Ikhlaas", "Tawheed", "Tauheed", "Qul Huwallah"],
  ["Daybreak", "Falak", "Falaq", "Qul Aoozu Birabbil Falaq"],
  ["Mankind", "Naas", "Nas", "Qul Aoozu Birabbin Naas"]
];
// s15: the Arabic names (quran.com), for searching in Arabic script.
const SURAH_AR = ["الفاتحة", "البقرة", "آل عمران", "النساء", "المائدة", "الأنعام", "الأعراف", "الأنفال", "التوبة", "يونس", "هود", "يوسف", "الرعد", "ابراهيم", "الحجر", "النحل", "الإسراء", "الكهف", "مريم", "طه", "الأنبياء", "الحج", "المؤمنون", "النور", "الفرقان", "الشعراء", "النمل", "القصص", "العنكبوت", "الروم", "لقمان", "السجدة", "الأحزاب", "سبإ", "فاطر", "يس", "الصافات", "ص", "الزمر", "غافر", "فصلت", "الشورى", "الزخرف", "الدخان", "الجاثية", "الأحقاف", "محمد", "الفتح", "الحجرات", "ق", "الذاريات", "الطور", "النجم", "القمر", "الرحمن", "الواقعة", "الحديد", "المجادلة", "الحشر", "الممتحنة", "الصف", "الجمعة", "المنافقون", "التغابن", "الطلاق", "التحريم", "الملك", "القلم", "الحاقة", "المعارج", "نوح", "الجن", "المزمل", "المدثر", "القيامة", "الانسان", "المرسلات", "النبإ", "النازعات", "عبس", "التكوير", "الإنفطار", "المطففين", "الإنشقاق", "البروج", "الطارق", "الأعلى", "الغاشية", "الفجر", "البلد", "الشمس", "الليل", "الضحى", "الشرح", "التين", "العلق", "القدر", "البينة", "الزلزلة", "العاديات", "القارعة", "التكاثر", "العصر", "الهمزة", "الفيل", "قريش", "الماعون", "الكوثر", "الكافرون", "النصر", "المسد", "الإخلاص", "الفلق", "الناس"];

// ── Naming a range for humans ─────────────────────────────────────
// Verse keys are canonical but unreadable — "4:24 → 5:82" tells a student
// nothing. This finds the most meaningful description a range actually earns,
// in order of how a hafiz thinks about position, and only falls back to raw
// keys when the range genuinely doesn't line up with anything.
//
// Derived, not stored: it works for auto-filled and legacy-inferred ranges that
// never had a typed label, and it can't go stale the way a saved string would.
function _juzStartingAt(abs){
  for(let j=0;j<30;j++){ const v=JUZ_START_VERSES[j]; if(absVerse(v.s,v.a)===abs) return j+1; }
  return null;
}

function _juzEndingAt(abs){
  for(let j=0;j<30;j++){
    const end = j<29 ? absVerse(JUZ_START_VERSES[j+1].s, JUZ_START_VERSES[j+1].a)-1 : 6236;
    if(end===abs) return j+1;
  }
  return null;
}

function describeRange(startKey, endKey){
  if(!keyValid(startKey) || !keyValid(endKey)) return '';
  let a=keyAbs(startKey), b=keyAbs(endKey);
  if(a>b) [a,b]=[b,a];

  // 1. Whole juz — the unit hifz is actually organised around
  const j1=_juzStartingAt(a), j2=_juzEndingAt(b);
  if(j1 && j2 && j1<=j2) return j1===j2 ? `Juz ${j1}` : `Juz ${j1}–${j2}`;

  const v1=verseFromAbs(a), v2=verseFromAbs(b);
  const nm = n => SURAH_NAMES[n-1] || `Surah ${n}`;

  // 2. Whole surah(s)
  if(v1.ayah===1 && v2.ayah===(AYAH_COUNTS[v2.surah-1]||0))
    return v1.surah===v2.surah ? nm(v1.surah) : `${nm(v1.surah)} – ${nm(v2.surah)}`;

  // 3. Part of a single surah — still far more readable than two keys
  if(v1.surah===v2.surah) return `${nm(v1.surah)} ${v1.ayah}–${v2.ayah}`;

  // 4. Genuinely arbitrary: name both ends by surah rather than bare numbers
  return `${nm(v1.surah)} ${v1.ayah} – ${nm(v2.surah)} ${v2.ayah}`;
}

// ── MEMORIZATION STRENGTH ─────────────────────────────────────────
// One number for "how solid was this?", combining how OFTEN the student
// slipped with how much HELP each slip needed.
//
// EVERY constant here is a guess awaiting real data. The whole block is built
// so that guess can be revised later WITHOUT invalidating history:
//
//   1. The model is VERSIONED (STRENGTH_MODEL.id). Any stored score records
//      which model produced it, so an aggregate never silently mixes scales.
//   2. Sessions store the RAW INPUTS (weighted penalty + verse count), not
//      just the score. A score is a lossy summary — you cannot re-derive it
//      under a new formula. The inputs you can, forever, without needing the
//      original mistake list.
//   3. Constants can be overridden at runtime (localStorage now, a backend
//      later) so a recalibrated model can ship without a code release.
const STRENGTH_MODEL_DEFAULT = {
  // v3 = v2's curve and weights, with TAJWEED MISTAKES EXCLUDED.
  //
  // Hifz strength measures retention: whether the memory holds. Tajweed
  // measures acquired skill, and it does not decay over a gap the way memory
  // does — so a score cannot be both. Until now tajweed mistakes were dragging
  // the score down at 0.25 each, not by any decision but because their null
  // correction fell through mistakeWeight's `?? w.c0`. Four tajweed marks on an
  // otherwise clean page cost 22 points.
  //
  // A NEW ID, not a tweak: every score already stored was computed with them
  // included, so v2 and v3 figures are on different footings and must never be
  // averaged. The raw inputs are stored precisely so history can be refit.
  id: 'strength-v3',
  // Lvl 0 is deliberately NOT zero: at zero, a recitation full of
  // self-corrections scores identically to a flawless one.
  weights: {c0:0.25, c1:1, c2:2, c3:3, c4:1},

  // v2 measures mistakes per PAGE, where v1 measured them per verse.
  //
  // A verse is not a unit of quantity. They run from two words to over a
  // hundred, so per-verse flattered short-verse passages — a juz 30 session
  // with many tiny verses got a large denominator and looked far more solid
  // than the same slips over a page of Al-Baqarah. A page is a near-constant
  // amount of text wherever you are in the mushaf, which is the property a
  // denominator needs.
  //
  // v1 and v2 scores are NOT comparable, which is exactly what `id` is for.
  // Existing sessions keep their recorded v1 score and model id; nothing is
  // rewritten. Where a score is recomputed for display, `pages` is derived
  // from the segment's own verse keys, so old sessions still score under v2
  // without their stored data being touched.
  unit: 'page',
  k: 3.44,            // decay constant. v1's 1/3 scaled by the mean verses per
                      // page (6236/604 = 10.32), so a typical session lands in
                      // the same band as before and only the DISTRIBUTION
                      // shifts — which is the point of the change.
  minPages: 0.5,      // below half a page, one mistake swings the score wildly
  minVerses: 10,      // v1 only; kept so an old model object still scores
  bands: [
    {min:90, label:'Very strong', color:'var(--green)',       key:'vstrong'},
    {min:75, label:'Strong',      color:'var(--teal)',        key:'strong'},
    {min:55, label:'Steady',      color:'var(--lvl1-yellow)', key:'steady'},
    {min:35, label:'Shaky',       color:'var(--lvl2-orange)', key:'shaky'},
    {min:0,  label:'Needs work',  color:'var(--red)',         key:'weak'},
  ],
};




// ── CALIBRATION ENVELOPE ──────────────────────────────────────────────────
// One object, one storage key, one entry point — so that moving calibration to
// a backend later is a single fetch and a single call, not a hunt through two
// apps for three localStorage keys.
//
// STRENGTH_MODEL and METRICS_MODEL are now VIEWS onto this envelope, refreshed
// together by syncCalibrationViews(). Every existing call site keeps working;
// the envelope is the single source of truth behind them.
//
// Why this is safe to recalibrate retroactively: sessions store the raw
// strengthInputs next to the score, and nothing in either app ever reads the
// stored score back — every displayed figure is recomputed from those inputs
// under the CURRENT model. Change the calibration and the whole history
// re-reads under it, with no migration and no data rewrite. The stored
// `strength.model` id stays as written, as provenance for what a score meant
// when it was captured.
const CALIBRATION_KEY = 'tehfiz_calibration';

const CALIBRATION_ID  = 'calibration-v1';

const CALIBRATION_LEGACY_KEYS = {strength:'tehfiz_strength_model', metrics:'tehfiz_metrics_model'};

// Sections THIS build knows how to apply. Sections it doesn't know are still
// carried through untouched — otherwise opening the teacher app, which has no
// metrics model, would silently strip the viewer's metrics calibration from
// shared storage the next time anything was saved.
function calibrationSections(){
  const s = {strength: STRENGTH_MODEL_DEFAULT};
  // eslint-disable-next-line no-undef -- defined by the viewer only; guarded by typeof
  if(typeof METRICS_MODEL_DEFAULT !== 'undefined') s.metrics = METRICS_MODEL_DEFAULT;
  return s;
}

function loadCalibration(){
  const sec = calibrationSections();
  const out = {id: CALIBRATION_ID};
  for(const k in sec) out[k] = {...sec[k]};
  // Fold in the pre-envelope per-model keys once, so anyone already carrying an
  // override doesn't lose it on upgrade.
  for(const k in CALIBRATION_LEGACY_KEYS){
    if(!out[k]) continue;
    try{
      const raw = localStorage.getItem(CALIBRATION_LEGACY_KEYS[k]);
      if(raw) out[k] = {...out[k], ...JSON.parse(raw)};
    }catch{}
  }
  try{
    const raw = localStorage.getItem(CALIBRATION_KEY);
    if(raw){
      const stored = JSON.parse(raw);
      for(const k in stored){
        if(k === 'id') continue;
        out[k] = out[k] ? {...out[k], ...stored[k]} : stored[k];   // unknown section: verbatim
      }
    }
  }catch{}
  return out;
}

// The only door in. A backend /calibration response can be handed here directly.
// Pass persist=false to preview a calibration without writing it.
function applyCalibration(obj, persist){
  if(obj && typeof obj === 'object'){
    for(const k in obj){
      if(k === 'id') continue;
      CALIBRATION[k] = CALIBRATION[k] ? {...CALIBRATION[k], ...obj[k]} : obj[k];
    }
  }
  syncCalibrationViews();
  if(persist !== false){
    try{ localStorage.setItem(CALIBRATION_KEY, JSON.stringify(CALIBRATION)); }catch{}
  }
  return CALIBRATION;
}



function syncCalibrationViews(){
  STRENGTH_MODEL = {...STRENGTH_MODEL_DEFAULT, ...(CALIBRATION.strength||{})};
  if(typeof METRICS_MODEL_DEFAULT !== 'undefined')
    // eslint-disable-next-line no-undef -- defined by the viewer only; guarded by typeof above
    METRICS_MODEL = {...METRICS_MODEL_DEFAULT, ...(CALIBRATION.metrics||{})};
}

function mistakeWeight(m, model){
  const w=(model||STRENGTH_MODEL).weights;
  return w[m?.correction] ?? w.c0;
}

// Stored inputs from before v2 have no `pages`. Rather than leave those
// sessions unscoreable, derive it from the segment's verse keys — exactly the
// same computation that produced it in the first place. The stored object is
// not modified; a copy is returned.

/* Stored inputs are a CACHE, and a cache computed under an older model is
   stale, not merely old.
   strength-v3 excludes tajweed mistakes; v2 counted them into `weighted` and
   into `byLevel.c0`. So a segment scored under v2 reads lower than the same
   segment scored today, and a trend line drawn from stored inputs steps upward
   at the deploy date for a reason no reader can see.
   The fix is not to approximate: `mistakes[]` travels in every payload, so the
   inputs can be recomputed EXACTLY. This follows the pattern already used by
   inputsWithPages() — adapt on read, never rewrite the stored record. */
function inputsAreCurrent(sess){
  const m = sess && sess.strength && sess.strength.model;
  // Absent model = pre-versioning, which predates v2 and certainly v3.
  return m === STRENGTH_MODEL.id;
}

function inputsWithPages(inp, sg){
  if(!inp) return inp;
  if(inp.pages) return inp;
  return {...inp, pages: segPageExtent(sg)};
}

// The session-level equivalent. A session has no single range, so its page
// extent is the sum over its scorable segments — the same sum that produced it
// when the session was saved under v2.
function sessionInputsWithPages(inp, segs){
  if(!inp) return inp;
  if(inp.pages) return inp;
  const pages = (segs||[]).filter(segmentScorable)
                          .reduce((n, sg) => n + segPageExtent(sg), 0);
  return {...inp, pages: +pages.toFixed(4)};
}

// Score from raw inputs — the single place the curve lives. Pure, so a server
// can run it over an aggregate to test a candidate model against history.
function strengthFromInputs(inp, model){
  const M = model||STRENGTH_MODEL;
  if(!inp) return null;
  // The denominator is the model's business, not the caller's. A v1 model
  // object still scores per verse, so a stored model can be replayed exactly.
  if(M.unit === 'page'){
    const p = inp.pages;
    if(!p || p < (M.minPages ?? 0.5)) return null;
    return Math.round(100 * Math.exp(-(inp.weighted/p) / M.k));
  }
  if(!inp.verses || inp.verses < M.minVerses) return null;
  return Math.round(100 * Math.exp(-(inp.weighted/inp.verses) / M.k));
}


function strengthBand(v, model){
  const M = model||STRENGTH_MODEL;
  if(v==null) return {label:'Not enough recited', color:'var(--ink3)', key:'none'};
  return M.bands.find(b=>v>=b.min) || M.bands[M.bands.length-1];
}

// s36: a band's colour for TEXT. The yellow of Steady is too light to read on a
// light page, so its words take the dark yellow the level labels already use.
function bandInk(b){ return b && b.key==='steady' ? 'var(--lvl1-ink)' : (b && b.color) || ''; }
// s36: a lesson's length in words. "18:00" beside a clock time read as another one.
function durationText(x){
  const c=String(x||'').trim().split(':').map(Number);
  if(c.length<2 || c.length>3 || c.some(v=>isNaN(v))) return String(x||'');
  const [h,m,sec]=c.length===3?c:[0,c[0],c[1]], n=Math.round(h*60+m+sec/60);
  if(n<1) return 'under a minute';
  return n<60 ? n+' min' : Math.floor(n/60)+' h'+(n%60?' '+(n%60)+' min':'');
}

// Mistakes falling inside a segment's own range (first-match-wins containment).
function mistakesInSegment(segs, seg, mistakes){
  return (mistakes||[]).filter(m=>segForMistake(segs, m)?.id === seg.id);
}

// A segment only earns a strength score if it was actually recited in full and
// its extent is trustworthy. Spot segments sample — their honest measure is the
// pass rate. Inferred extents are a lower bound, so any rate built on them is
// inflated exactly for the best sessions.
function segmentScorable(seg){
  return seg && seg.mode!=='spot'
      && seg.startSrc!=='inferred' && seg.endSrc!=='inferred'
      && !!segVerseCount(segOrdered(seg));
}

function segmentStrengthInputs(segs, seg, mistakes){
  if(!segmentScorable(seg)) return null;
  return strengthInputs(mistakesInSegment(segs, seg, mistakes),
                        segVerseCount(segOrdered(seg)),
                        segPageExtent(seg));
}

function segmentStrength(segs, seg, mistakes, model){
  return strengthFromInputs(segmentStrengthInputs(segs, seg, mistakes), model);
}

// Session inputs pool only the scorable segments, weighting by verses so a
// 200-verse passage isn't outvoted by a 12-verse one.
function sessionStrengthInputs(segs, mistakes){
  const usable=(segs||[]).filter(segmentScorable);
  if(!usable.length) return null;
  const acc={verses:0,pages:0,mistakes:0,byLevel:{c0:0,c1:0,c2:0,c3:0,c4:0},weighted:0};
  usable.forEach(sg=>{
    const i=segmentStrengthInputs(segs, sg, mistakes);
    acc.verses+=i.verses; acc.pages+=i.pages||0; acc.mistakes+=i.mistakes; acc.weighted+=i.weighted;
    Object.keys(acc.byLevel).forEach(k=>acc.byLevel[k]+=i.byLevel[k]);
  });
  acc.weighted=+acc.weighted.toFixed(4);
  // Segments are summed, not merged: two segments on the same page contribute
  // their own shares. That is right when they cover different verses, and
  // overcounts only if a teacher records overlapping segments, which the
  // segment editor does not produce.
  acc.pages=+acc.pages.toFixed(4);
  return acc;
}

function sessionStrength(segs, mistakes, model){
  return strengthFromInputs(sessionStrengthInputs(segs, mistakes), model);
}

/* ── The teacher's own grade (s13) ─────────────────────────────────────
   Optional, per segment (sg.teacherGrade) and for the whole session
   (sess.teacherGrade): {pct, band, at}. The teacher may give a %, a band, or
   both, and each is kept exactly as given (null when not given): "70% but I'd
   call it Strong" is information the model should learn from. Where only one
   was given, the other is read from it — a band alone scores as its middle %,
   a % alone shows in the band it falls in. The computed inputs are stored beside it, untouched, so the
   model's weights can be fitted to teachers' judgement later.
   Everywhere a strength is shown, the teacher's grade wins when present. */
const STRENGTH_BAND_MIDS = {vstrong:95, strong:82, steady:65, shaky:45, weak:17};
// The % the teacher typed, or null — no fallback (exports, the editor).
function teacherSetPct(g){
  const n = g && g.pct != null && g.pct !== '' ? Number(g.pct) : NaN;
  return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : null;
}
// The band the teacher chose, or null.
function teacherSetBand(g){ return g && g.band && STRENGTH_BAND_MIDS[g.band] != null ? g.band : null; }
// The teacher's score: the typed %, else the middle of the chosen band.
function teacherPct(g){
  const n = teacherSetPct(g);
  if(n != null) return n;
  const b = teacherSetBand(g);
  return b ? STRENGTH_BAND_MIDS[b] : null;
}
// The band to SHOW beside a value: the teacher's chosen band if any, else the
// band the value falls in.
function gradedBand(x, value){
  const k = teacherSetBand(x && x.teacherGrade);
  return (k && STRENGTH_MODEL.bands.find(b=>b.key===k)) || strengthBand(value);
}
// A band-only grade: there is no real % to print.
function bandOnly(x){ const g = x && x.teacherGrade; return !!g && teacherSetPct(g) == null && teacherSetBand(g) != null; }
// "70% — Strong", or just "Strong" for a band-only grade.
function gradeText(x, value){
  const b = gradedBand(x, value);
  return bandOnly(x) || value == null ? b.label : value + '% — ' + b.label;
}
function isTeacherGraded(x){ return teacherPct(x && x.teacherGrade) != null; }
// The value to SHOW: the teacher's grade if given, else the computed one.
function gradedValue(x, computed){ const t = teacherPct(x && x.teacherGrade); return t != null ? t : computed; }
// Build a grade from what the teacher gave; null when they gave nothing.
function makeGrade(pct, band){
  const p = teacherSetPct({ pct }), b = teacherSetBand({ band });
  return p == null && b == null ? null : { pct: p, band: b, at: Date.now() };
}

// Verses with no mistake at all — the most immediately readable figure here.
function cleanVerseStats(segs, seg, mistakes){
  const n = segVerseCount(segOrdered(seg));
  if(!n) return null;
  const hit = new Set(mistakesInSegment(segs, seg, mistakes).map(m=>`${m.surah}:${m.ayah}`));
  return {total:n, clean:n-hit.size, pct: Math.round((n-hit.size)/n*100)};
}

// Registered QCF faces for THIS document.
//
// Deliberately NOT seeded from sessionStorage. sessionStorage survives a
// same-tab navigation (and a reload) but `document.fonts` does not — it belongs
// to the document, and the navigation destroys it. Seeding from storage made
// loadQcfFonts() skip document.fonts.add() for fonts the new document had never
// registered, so every `font-family:'qcf-pN-v2'` resolved to nothing and the
// mushaf rendered blank. It only looked like a cache problem because opening a
// new tab gives a fresh sessionStorage and therefore works.
//
// The .woff2 files are still served from the browser's HTTP cache, so
// re-registering after a navigation costs no network traffic — only a cheap
// FontFace construction. That is the right trade.
const loadedQcfFonts = new Set();

function sessionTypesActive(){ return SESSION_TYPE_PRESETS[_sessionTypePreset] || SESSION_TYPE_PRESETS.plain; }

// Terminology is a READER's preference, not a property of the file. A session
// still records the sessionTypeConfig it was captured under — useful provenance —
// but it no longer dictates display, because otherwise whoever opened the file
// could never change what they see. Stage ids are fixed and only labels vary, so
// relabelling never rewrites what a past session meant.
//
// This is emphatically NOT true of mistake types: resolveType(cfg, id) must keep
// honouring the stored catalog, or a historical mistake gets redefined out from
// under the teacher who logged it. Different config, different rule.
function sessionTypeLabel(id){
  const list = sessionTypesActive();
  return (list.find(t=>t.id===id) || list[0]).label;
}

// ═══════════════════════════════════════════════════════════════════
// COMPACT UI DETECTION — single source of truth for "mobile mode"
// ═══════════════════════════════════════════════════════════════════
// Width alone misses landscape phones (most are 750–930px wide, well past
// the old 680/700px breakpoints). A phone in landscape is short instead of
// narrow, so we also flag anything short AND touch-capable (pointer:coarse
// excludes a desktop user who's just resized a mouse-driven window short).
// CSS keys off body.compact-ui instead of raw @media so this JS check and
// the stylesheet can never disagree, and both react live to rotation.
function isCompactViewport(){
  const shortLandscape = window.innerHeight <= 500 &&
    window.matchMedia('(pointer:coarse)').matches;
  /* Portrait tablets (iPad 768–1024 wide) use the same layout as phones: the
     side panel becomes a drawer and the mistake form a bottom sheet, so the
     page gets the full width. Docked, the 310px panel left the mushaf a third
     of the screen. Landscape tablets keep the docked panel — there is room. */
  const portraitTablet = window.innerWidth <= 1024 && window.innerHeight > window.innerWidth;
  return window.innerWidth <= 700 || shortLandscape || portraitTablet;
}

// Count how many .msl lines are at least partially visible in the panel right now
function _countVisibleMslLines(panel){
  const panelRect = panel.getBoundingClientRect();
  const pages = [...panel.querySelectorAll('.mushaf-page[id^="pg-"]')].filter(el=>{
    const r = el.getBoundingClientRect();
    return r.bottom >= panelRect.top && r.top <= panelRect.bottom;
  });
  // Count only fully visible lines — same standard as PageUp/PageDown anchor detection
  return pages.flatMap(p=>[...p.querySelectorAll('.msl')]).filter(l=>{
    const r = l.getBoundingClientRect();
    return r.top >= panelRect.top - 1 && r.bottom <= panelRect.bottom + 1;
  }).length;
}

// Scroll exactly `lineCount` lines in `direction` (+1 down, -1 up).
// Anchors to fully visible lines only — partial lines at viewport edges are excluded,
// matching the precision of PageUp/PageDown.
function scrollMushafByLines(lineCount, direction){
  const panel = document.getElementById('pageContent');
  if(!panel) return false;
  if(viewMode !== 'mushaf'){
    panel.scrollBy({top: direction>0?panel.clientHeight:-panel.clientHeight, behavior:'smooth'});
    return true;
  }
  const panelRect = panel.getBoundingClientRect();
  const candidatePages = [...panel.querySelectorAll('.mushaf-page[id^="pg-"]')].filter(el=>{
    const r = el.getBoundingClientRect();
    return r.bottom >= panelRect.top - panelRect.height && r.top <= panelRect.bottom + panelRect.height;
  });
  if(!candidatePages.length){
    panel.scrollBy({top: direction>0?panel.clientHeight:-panel.clientHeight, behavior:'smooth'});
    return true;
  }
  const lines = candidatePages.flatMap(p=>[...p.querySelectorAll('.msl')]);
  if(!lines.length){
    panel.scrollBy({top: direction>0?panel.clientHeight:-panel.clientHeight, behavior:'smooth'});
    return true;
  }

  if(direction > 0){
    // Scrolling down: anchor to the first fully visible line from the top
    let anchorIdx = 0;
    for(let i=0; i<lines.length; i++){
      const r = lines[i].getBoundingClientRect();
      if(r.top >= panelRect.top - 1 && r.bottom <= panelRect.bottom + 1){
        anchorIdx = i; break;
      }
    }
    const targetIdx = Math.min(anchorIdx + lineCount, lines.length - 1);
    const r = lines[targetIdx].getBoundingClientRect();
    panel.scrollBy({top: r.top - panelRect.top, behavior:'smooth'});
  } else {
    // Scrolling up: anchor to the last fully visible line from the bottom
    let anchorIdx = 0;
    for(let i=lines.length-1; i>=0; i--){
      const r = lines[i].getBoundingClientRect();
      if(r.top >= panelRect.top - 1 && r.bottom <= panelRect.bottom + 1){
        anchorIdx = i; break;
      }
    }
    const targetIdx = Math.max(anchorIdx - lineCount, 0);
    const r = lines[targetIdx].getBoundingClientRect();
    panel.scrollBy({top: r.bottom - panelRect.bottom, behavior:'smooth'});
  }
  return true;
}

// The teacher's copy of the reference. Letter text comes straight from the
// MAKHRAJ table the sub-rule row is built on — one source, so the guide cannot
// describe a letter one way while the button records it another. The rule text
// is written out here because the rule table holds labels, not explanations.
const TAJWEED_GUIDE = {
  madd_tabee:          'A madd letter carrying no vowel after its matching harakah — alif after fatha, waw after damma, yaa after kasra. Hold it two counts.',
  madda_normal:        'The same two counts, but written as a small alef, waw or yaa above the line rather than as a full letter.',
  madda_permissible:   'Held for two, four or six counts. Whichever you choose, keep it the same throughout.',
  madda_obligatory:    'A madd letter followed by hamza in the same word. Hold it four to five counts.',
  madda_necessary:     'A madd letter followed by a sukoon or shadda. Hold it a full six counts.',
  ghunnah:             'A nasal sound held about two counts, on a noon or meem carrying shadda.',
  ikhafa:              'Hide the noon saakin or tanween into the letter after it, with a light nasal sound.',
  ikhafa_shafawi:      'Meem saakin before a baa: hide it lightly with ghunnah, lips barely meeting.',
  idgham_ghunnah:      'Merge the noon saakin or tanween into the next letter and hold the ghunnah.',
  idgham_wo_ghunnah:   'Merge the noon saakin or tanween into the laam or raa, with no nasal sound.',
  idgham_shafawi:      'Meem saakin before another meem: merge the two and hold the ghunnah.',
  idgham_mutajanisayn: 'Two letters from the same articulation point — the first merges into the second.',
  idgham_mutaqaribayn: 'Two letters from neighbouring points — the first merges into the second.',
  iqlab:               'Noon saakin or tanween before a baa becomes a hidden meem, with ghunnah.',
  qalaqah:             'A slight bounce or echo on the letter when it carries a sukoon.',
  laam_shamsiyah:      'The laam of al- is not pronounced; the letter after it is doubled instead.',
  slnt:                'Written, but not pronounced.',
  ham_wasl:            'Sounded only if you begin here. Joined to the word before, it drops away.',
};

 // phones start near full width (95%); level 0 is 60%, which left Quran words 9px tall on a 390px screen
const MUSHAF_ZOOM_BASE_PCT = 60;

   // level 0 = 60% of viewport width
const MUSHAF_ZOOM_STEP_PCT = 5;

    // each +/- step = 5% of viewport width
const MUSHAF_ZOOM_MIN_PCT  = 15;

   // floor — never below 15% of viewport width
const MUSHAF_ZOOM_MAX_PCT  = 150;

  // ceiling — never above 150% of viewport width
// A pure percentage floor breaks down on narrow windows: 15% of a 1920px screen
// is a workable 288px, but 15% of a 700px screen is an unworkable 105px — too
// narrow for the inner border + padding + chrome to render at all. This absolute
// pixel floor is taken together with the percentage floor (whichever is larger
// wins) so small windows never collapse below a still-readable minimum.
const MUSHAF_ABS_MIN_WIDTH_PX = 240;

const MUSHAF_REF_WIDTH = 680;

      // reference width all existing em/px CSS assumes
const MUSHAF_REF_FONT  = 26;

       // font size at the reference width
// Fixed reference-scale (680px/26px) offsets that must scale together as ONE
// coherent layout, not as independently-floored values — otherwise the hizb
// marker's position relative to the margin drifts at the extremes.
const MUSHAF_REF_INNER_PADDING = 36;

 // .mushaf-page-body padding (left/right) at ref scale
const MUSHAF_REF_GUTTER_MARGIN_L = 48;

 // .mushaf-page-body left margin at ref scale
const MUSHAF_REF_GUTTER_MARGIN_R = 48;

 // .mushaf-page-body right margin at ref scale (teacher app only)
const MUSHAF_REF_HIZB_SIZE = 34;

 // true from confirmPosNavEdit() until scroll fully settles

let _posNavAyahAt = 0;
function setupPosNavScrollTracking(){
  const panel = document.getElementById('pageContent');
  if(!panel || _posNavScrollHandlerAttached) return;
  panel.addEventListener('scroll', ()=>{
    if(viewMode !== 'mushaf') return;
    // Cheap fields (page/juz/surah) update on a rAF throttle — tied to the
    // browser's paint cycle, never firing faster than once per frame.
    if(!_posNavRafPending){
      _posNavRafPending = true;
      requestAnimationFrame(()=>{
        _posNavRafPending = false;
        updateLivePosition_cheap();
      });
    }
    // Ayah requires per-line geometry, which is heavier — only recompute once
    // scrolling has settled, not on every frame while actively scrolling.
    clearTimeout(_posNavAyahDebounceTimer);
    _posNavAyahDebounceTimer = setTimeout(updateLivePosition_ayah, 180);
    // s31: auto-scroll moves the page every frame, so "once scrolling has
    // settled" never came and the verse in the nav bar stayed where auto-scroll
    // started. While the page keeps moving, update it every 400ms as well.
    const _now = performance.now();
    if(_now - _posNavAyahAt > 400){ _posNavAyahAt = _now; updateLivePosition_ayah(); }
  }, {passive:true});
  _posNavScrollHandlerAttached = true;
}

// Finds whichever .mushaf-page is at the top of the viewport right now.
function _posNavTopPage(){
  const panel = document.getElementById('pageContent');
  if(!panel) return null;
  const panelRect = panel.getBoundingClientRect();
  const pages = panel.querySelectorAll('.mushaf-page[id^="pg-"]');
  for(const el of pages){
    const r = el.getBoundingClientRect();
    if(r.bottom > panelRect.top) return el;
  }
  return pages.length ? pages[pages.length-1] : null;
}

// Cheap update: Page number, Juz, and Surah label — all derivable directly
// from the top page's id/data attributes, no per-line geometry needed.
function updateLivePosition_cheap(){
  if(_posNavEditing || _posNavNavigating) return; // don't fight the user while editing or navigating
  const topEl = _posNavTopPage();
  if(!topEl) return;
  const m = topEl.id.match(/^pg-(\d+)$/);
  if(!m) return;
  const pg = +m[1];
  const pageJuz = mzJuzOfPage(pg);
  const ji = document.getElementById('jumpPageInput');
  if(ji && document.activeElement!==ji) ji.value = mzNo(pg);
  const juzSelEl = document.getElementById('juzSel');
  if(juzSelEl && document.activeElement!==juzSelEl) juzSelEl.value = pageJuz;
  const surahFirst = +(topEl.dataset.surahFirst||0);
  _posNavLastTopPage = topEl;
  _posNavLastSurah = surahFirst || _posNavLastSurah;
  // Surah-only part of the label updates immediately; ayah is filled in by the
  // debounced pass below (or shown blank momentarily right after a fast scroll).
  _renderPosNavLabel(surahFirst, _posNavLastAyah);
}

function _renderPosNavLabel(surah, ayah){
  // The compact header shows the same position on its Go to button.
  if(window.TehfizHeader) window.TehfizHeader.syncPosition();
  const label = document.getElementById('posNavLabel');
  if(!label) return;
  if(!surah){ label.textContent = '—'; return; }
  const name = SURAH_NAMES[surah-1] || '';
  const maxAyah = AYAH_COUNTS[surah-1] || 1;
  label.textContent = ayah ? `${name}: ${ayah} / ${maxAyah}` : name;
}

// ── CLICK-TO-EDIT ────────────────────────────────────────────────────
function openPosNavEdit(){
  const wrap = document.getElementById('posNav');
  if(!wrap) return;
  _posNavEditing = true;
  const surah = _posNavLastSurah || 1;
  const ayah = _posNavLastAyah || 1;
  const maxAyah = AYAH_COUNTS[surah-1] || 1;
  wrap.innerHTML = `
    <div class="pos-nav-edit">
      <div class="pos-surah-pick">
        <input type="text" class="sel pos-surah-input" id="posNavSurahInput"
          value="${surah}. ${SURAH_NAMES[surah-1]||''}" autocomplete="off" spellcheck="false"
          placeholder="Type surah name or number"
          onfocus="_posNavSurahFocus(this)"
          onblur="_posNavSurahBlur()"
          oninput="_posNavSurahSearch(this.value)"
          onkeydown="_posNavSurahKey(event)"/>
        <div class="pos-surah-list" id="posNavSurahList"></div>
      </div>
      <input type="hidden" id="posNavSurahSel" value="${surah}">
      <input type="number" class="pos-ayah-input" id="posNavAyahInput" min="1" max="${maxAyah}" value="${ayah}"
        onkeydown="if(event.key==='Enter')confirmPosNavEdit()"
        oninput="_posNavAyahInputChanged()"/>
      <span class="pos-nav-ayah-max" id="posNavAyahMax">/ ${maxAyah}</span>
      <button class="pos-go-btn" onclick="confirmPosNavEdit()">Go</button>
    </div>`;
  // Focus the SURAH box, not the ayah box. The ayah field is type="number",
  // so while it took focus on open, typing a surah name went straight into a
  // numeric input that silently discards letters — the search was unreachable
  // unless you happened to click the surah box first. Focusing here fires
  // _posNavSurahFocus, which blanks the field and drops the full list open, so
  // the editor opens already looking like the search box it is.
  // _posNavPickSurah then hands focus on to the ayah box, keeping
  // surah -> Enter -> ayah -> Enter a pure keyboard chain.
  document.getElementById('posNavSurahInput')?.focus();
  // Clicking anywhere outside cancels edit mode without navigating.
  // pointerdown, NOT click: _posNavPickSurah hides the dropdown on mousedown,
  // so by the time click is dispatched the option is out of the layout and the
  // event retargets to <body> - which read as an outside click and dismissed
  // the editor the moment a surah was picked with the mouse.
  setTimeout(()=>document.addEventListener('pointerdown', _posNavOutsideClick), 0);
}

function _posNavSurahSearch(q){
  const list=document.getElementById('posNavSurahList');
  if(!list) return;
  // Ignore the "18. Al-Kahf" prefix the field shows when untouched
  const clean=String(q||'').replace(/^\s*\d+\.\s*/,'');
  const hits=surahMatches(clean, 114);
  _posNavSurahHi=0;
  list.innerHTML = hits.length
    ? hits.map((x,i)=>`<button class="pos-surah-opt${i===0?' hi':''}" data-num="${x.num}"
        onmousedown="event.preventDefault();_posNavPickSurah(${x.num})">
        <span class="pos-surah-n">${x.num}</span>${esc(x.name)}
        <span class="pos-surah-v">${AYAH_COUNTS[x.num-1]}</span></button>`).join('')
    : `<div class="pos-surah-empty">No match</div>`;
  list.classList.add('open');
}

function _posNavPickSurah(num){
  const hid=document.getElementById('posNavSurahSel');
  const inp=document.getElementById('posNavSurahInput');
  const list=document.getElementById('posNavSurahList');
  if(hid) hid.value=num;
  if(inp) inp.value=`${num}. ${SURAH_NAMES[num-1]||''}`;
  if(list) list.classList.remove('open');
  _posNavSurahChanged();
  document.getElementById('posNavAyahInput')?.focus();
  document.getElementById('posNavAyahInput')?.select();
}

// Blank the field on focus so the placeholder shows and the full list drops
// open — the previous select() left "18. Al-Kahf" sitting there looking like
// a value, not a query. The hidden #posNavSurahSel still holds the real
// selection throughout, so confirmPosNavEdit() is unaffected by the blank.
function _posNavSurahFocus(inp){
  inp.value='';
  _posNavSurahSearch('');
}

// Leaving without picking restores the display text from the hidden field,
// so the user never walks away from an empty-looking surah box. Picking with
// the mouse can't hit this first: the option's mousedown preventDefault holds
// focus, and _posNavPickSurah writes the hidden field before moving focus, so
// the restore is idempotent either way.
function _posNavSurahBlur(){
  const hid=document.getElementById('posNavSurahSel');
  const inp=document.getElementById('posNavSurahInput');
  const list=document.getElementById('posNavSurahList');
  list?.classList.remove('open');
  if(hid&&inp){ const n=+hid.value; inp.value = n ? `${n}. ${SURAH_NAMES[n-1]||''}` : ''; }
}

function _posNavSurahKey(e){
  const list=document.getElementById('posNavSurahList');
  const opts=[...(list?.querySelectorAll('.pos-surah-opt')||[])];
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();
    if(!opts.length) return;
    _posNavSurahHi=Math.max(0,Math.min(opts.length-1,_posNavSurahHi+(e.key==='ArrowDown'?1:-1)));
    opts.forEach((o,i)=>o.classList.toggle('hi', i===_posNavSurahHi));
    opts[_posNavSurahHi].scrollIntoView({block:'nearest'});
  } else if(e.key==='Enter'){
    e.preventDefault();
    if(opts.length) _posNavPickSurah(+opts[_posNavSurahHi].dataset.num);
  } else if(e.key==='Escape'){
    list?.classList.remove('open');
  }
}

function _posNavAyahInputChanged(){
  const input = document.getElementById('posNavAyahInput');
  const maxEl = document.getElementById('posNavAyahMax');
  if(!input) return;
  const max = parseInt(input.max, 10) || 1;
  const val = parseInt(input.value, 10);
  const over = !isNaN(val) && val > max;
  input.classList.toggle('over-max', over);
  if(maxEl) maxEl.style.color = over ? '#ff9999' : 'rgba(255,255,255,.4)';
}

function _posNavSurahChanged(){
  const sel = document.getElementById('posNavSurahSel');
  const input = document.getElementById('posNavAyahInput');
  const maxEl = document.getElementById('posNavAyahMax');
  if(!sel || !input) return;
  const surah = +sel.value;
  const maxAyah = AYAH_COUNTS[surah-1] || 1;
  input.max = maxAyah;
  input.value = 1;
  input.classList.remove('over-max');
  if(maxEl){ maxEl.textContent = `/ ${maxAyah}`; maxEl.style.color = 'rgba(255,255,255,.4)'; }
}

function _posNavOutsideClick(e){
  const wrap = document.getElementById('posNav');
  if(wrap && !wrap.contains(e.target)){
    closePosNavEdit();
  }
}

function closePosNavEdit(){
  document.removeEventListener('pointerdown', _posNavOutsideClick);
  _posNavEditing = false;
  const wrap = document.getElementById('posNav');
  if(!wrap) return;
  wrap.innerHTML = `<span class="pos-nav-label" id="posNavLabel" onclick="openPosNavEdit()" title="Click to jump to a specific Surah:Ayah">—</span>`;
  _renderPosNavLabel(_posNavLastSurah, _posNavLastAyah);
}

async function confirmPosNavEdit(){
  const sel = document.getElementById('posNavSurahSel');
  const input = document.getElementById('posNavAyahInput');
  if(!sel || !input) return;
  const surah = +sel.value;
  const maxAyah = AYAH_COUNTS[surah-1] || 1;
  let ayah = parseInt(input.value, 10) || 1;
  ayah = Math.max(1, Math.min(maxAyah, ayah));
  document.removeEventListener('pointerdown', _posNavOutsideClick);
  _posNavEditing = false;
  _posNavNavigating = true; // pause live tracking for the full async navigation
  // Update the label to the TARGET immediately so the user sees their
  // selection, not whatever was at the top of the screen before.
  _posNavLastSurah = surah;
  _posNavLastAyah = ayah;
  closePosNavEdit(); // now renders the target surah:ayah in the label
  await navigateToVerse(surah, ayah, 1);
  // Instead of a fixed timeout, poll until the viewport has actually reached
  // the target verse (or a 3-second hard cap in case the verse isn't found).
  _posNavWaitForScrollArrival(surah, ayah);
}

function _posNavWaitForScrollArrival(targetSurah, targetAyah){
  const started = Date.now();
  const HARD_CAP_MS = 3000;
  function check(){
    // Check whether the live-position logic now agrees with our target.
    // Re-use the same first-visible-word walk as updateLivePosition_ayah.
    const panel = document.getElementById('pageContent');
    const topEl = _posNavTopPage();
    if(panel && topEl){
      const panelRect = panel.getBoundingClientRect();
      // s22: the teacher app marks words data-surah/data-ayah, the viewer
      // data-s/data-a. Reading only the first meant the viewer never saw the
      // arrival and live tracking stayed paused for the full hard cap.
      const words = topEl.querySelectorAll('.qcf-word[data-pos]');
      for(const w of words){
        if(+w.dataset.pos !== 1) continue;
        const r = w.getBoundingClientRect();
        if(r.top >= panelRect.top - 2){
          if(+(w.dataset.surah ?? w.dataset.s) === targetSurah && +(w.dataset.ayah ?? w.dataset.a) === targetAyah){
            // Viewport has arrived — resume live tracking
            _posNavNavigating = false;
            return;
          }
          break; // found the first visible word, it's not ours yet
        }
      }
    }
    if(Date.now() - started < HARD_CAP_MS){
      requestAnimationFrame(check);
    } else {
      _posNavNavigating = false; // give up and let live tracking take over
    }
  }
  requestAnimationFrame(check);
}

// Finds whichever .mushaf-page is currently at the top of the viewport and
// records HOW FAR INTO that page (as a fraction of its height, not a pixel
// offset) the viewport's top edge currently sits. A fraction survives the
// page's height changing; a raw pixel offset would not.
function captureMushafScrollAnchor(){
  const panel = document.getElementById('pageContent');
  if(!panel) return null;
  const panelRect = panel.getBoundingClientRect();
  const pages = panel.querySelectorAll('.mushaf-page[id^="pg-"]');
  for(const el of pages){
    const r = el.getBoundingClientRect();
    // The page whose bottom is still below the viewport's top edge (i.e. the
    // page currently spanning or just below the top of the visible area).
    if(r.bottom > panelRect.top){
      const pageHeight = r.height || 1;
      const fraction = (panelRect.top - r.top) / pageHeight; // can be negative if page starts below top
      return {pageId: el.id, fraction};
    }
  }
  return null;
}

// Restores scroll position using a previously captured anchor — finds the same
// page (now resized) and scrolls so the viewport top sits at the same
// fractional position within it.
function restoreMushafScrollAnchor(anchor){
  if(!anchor) return;
  const panel = document.getElementById('pageContent');
  const el = anchor.pageId ? document.getElementById(anchor.pageId) : null;
  if(!panel || !el) return;
  const panelRect = panel.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const targetTopInViewport = anchor.fraction * r.height;
  // Current offset of the page's top relative to the panel's scroll position
  const pageTopInScroll = panel.scrollTop + (r.top - panelRect.top);
  panel.scrollTop = pageTopInScroll + targetTopInViewport;
}

// Applies the page-frame/body sizing (width, font, margin, padding, CSS zoom
// vars, buffer blocks) to a specific set of page elements. Pulled out as its
// own function so applyMushafZoomToDOM can call it twice: once synchronously
// for visible pages, then again in progressive batches for everything else.
function _applyMushafZoomToPages(pages, m){
  pages.forEach(el=>{
    el.style.width = m.width + 'px';
    el.style.transform = '';
    el.style.marginBottom = '32px';
    el.style.setProperty('--mz-header-pad-v', m.headerPadV+'px');
    el.style.setProperty('--mz-header-pad-h', m.headerPadH+'px');
    el.style.setProperty('--mz-header-gap', m.headerGap+'px');
    el.style.setProperty('--mz-header-juz-font', m.headerJuzFont+'px');
    el.style.setProperty('--mz-header-surah-font', m.headerSurahFont+'px');
    el.style.setProperty('--mz-header-surahen-font', m.headerSurahEnFont+'px');
    el.style.setProperty('--mz-header-minwidth', m.headerMinWidth+'px');
    el.style.setProperty('--mz-footer-height', m.footerHeight+'px');
    el.style.setProperty('--mz-footer-orn-pad', m.footerOrnPad+'px');
    el.style.setProperty('--mz-footer-orn-h', m.footerOrnH+'px');
    el.style.setProperty('--mz-footer-num-font', m.footerNumFont+'px');
    /* Without this the readout keeps the size it was built at while the page
       around it rescales — which is the same trap the ruku badge fell into. */
    el.style.setProperty('--mz-footer-prog', m.footerProgFont+'px');
    el.style.setProperty('--mz-footer-num-pad', m.footerNumPad+'px');
    const body = el.querySelector('.mushaf-page-body');
    if(body){
      body.style.fontSize = m.font + 'px';
      body.style.margin = `10px ${m.marginRight}px 10px ${m.marginLeft}px`;
      body.style.padding = `10px ${m.innerPadding}px 8px`;
    }
    el.querySelectorAll('.msl-buffer').forEach(bEl=>{
      const half = parseFloat(bEl.dataset.halfDeficit);
      if(!isNaN(half)) bEl.style.height = Math.round(half * mslLineEm() * m.font) + 'px';
    });
    el.dataset.zoomApplied = '1'; // marks this page as caught up to the current zoom
  });
}

 // invalidates any in-flight batch when a new zoom change starts

function applyMushafZoomToDOM(m){
  const _zoomAnchor = captureMushafScrollAnchor();
  const panel = document.getElementById('pageContent');
  const allPages = panel ? [...panel.querySelectorAll('.mushaf-page[id^="pg-"]')] : [];

  // Cancel any catch-up batch still running from a previous zoom step — its
  // work is now stale (a newer zoom level has superseded it).
  const myToken = ++_mushafZoomBatchToken;

  // STEP 1 — find which pages are actually visible (or just outside the
  // viewport) RIGHT NOW. This only reads getBoundingClientRect on page-wrapper
  // elements (one per page), not on every word span, so its cost scales with
  // page count, never with content density.
  let visiblePages = allPages, restPages = [];
  if(panel && allPages.length){
    const panelRect = panel.getBoundingClientRect();
    const margin = panelRect.height; // one viewport of slack on each side
    visiblePages = allPages.filter(el=>{
      const r = el.getBoundingClientRect();
      return r.bottom >= panelRect.top - margin && r.top <= panelRect.bottom + margin;
    });
    const visibleSet = new Set(visiblePages);
    restPages = allPages.filter(el=>!visibleSet.has(el));
  }

  // STEP 2 — resize the visible set synchronously. This is what the user is
  // watching, so it must be instant regardless of how many more pages are
  // loaded elsewhere in the document.
  _applyMushafZoomToPages(visiblePages, m);
  updateMushafZoomIndicator();

  // STEP 3 — restore scroll position next frame (after the browser relayouts
  // from the writes above on its own schedule, not forced synchronously now).
  requestAnimationFrame(()=>{
    if(myToken !== _mushafZoomBatchToken) return; // superseded by a newer zoom change
    // Off-screen pages that have never been shown reserve this height. Set
    // BEFORE the restore: changing it resizes those pages, and the browser does
    // not compensate for a change made on the scroller itself, so the restore
    // has to measure the layout after it.
    _syncMushafPageBlockSize(panel);
    restoreMushafScrollAnchor(_zoomAnchor);
    _applyHizbZoomToPages(visiblePages, m);

    // STEP 4 — catch up every other loaded page in small batches across
    // subsequent frames, nearest-to-viewport first. Off-screen, so any user
    // scrolling toward them has time (each batch runs ~16ms apart, far faster
    // than a manual scroll covers a page's worth of distance) to catch up
    // before they'd actually see an unresized page.
    if(restPages.length){
      const panelRectNow = panel.getBoundingClientRect();
      const center = (panelRectNow.top + panelRectNow.bottom) / 2;
      restPages.sort((a,b)=>{
        const da = Math.abs((a.getBoundingClientRect().top) - center);
        const db = Math.abs((b.getBoundingClientRect().top) - center);
        return da - db;
      });
      let idx = 0;
      const BATCH_SIZE = 4;
      function nextBatch(){
        if(myToken !== _mushafZoomBatchToken) return; // a newer zoom change took over
        const batch = restPages.slice(idx, idx+BATCH_SIZE);
        idx += BATCH_SIZE;
        _applyMushafZoomToPages(batch, m);
        _applyHizbZoomToPages(batch, m);
        if(idx < restPages.length) requestAnimationFrame(nextBatch);
      }
      requestAnimationFrame(nextBatch);
    }
  });
}

// Keeps the slider's thumb position in sync with mushafZoomLevel, whichever
// path changed it (buttons, keyboard, Fit, or the slider itself). No numeric
// readout — the slider position alone communicates relative size, which avoids
// implying a precision (e.g. "25%") that the absolute pixel floor could
// silently contradict once a narrow window overrides the requested size.
function updateMushafZoomIndicator(){
  const slider = document.getElementById('mushafZoomSlider');
  if(slider && +slider.value !== mushafZoomLevel) slider.value = mushafZoomLevel;
}

// Called directly by the slider's oninput — jumps straight to the dragged level.
/* Buttons, keys and the slider set the level; the page is resized at most once
   per frame, at the latest level. A slider drag fires far more often than a
   slower device can lay the page out, and every skipped intermediate size is
   work nobody would have seen. */
let _zoomApplyRaf = 0;
function _scheduleMushafZoomApply(){
  updateMushafZoomIndicator();
  if(_zoomApplyRaf) return;
  _zoomApplyRaf = requestAnimationFrame(()=>{
    _zoomApplyRaf = 0;
    applyMushafZoomToDOM(computeMushafZoomMetrics());
  });
}
function setMushafZoomLevel(level){
  mushafZoomLevel = parseInt(level, 10) || 0;
  _scheduleMushafZoomApply();
}

function changeMushafZoom(delta){
  mushafZoomLevel += delta;
  _scheduleMushafZoomApply();
}

// ═══════════════════════════════════════════════════════════════════
// AUTO-SCROLL — hands-free teleprompter-style scrolling
// ═══════════════════════════════════════════════════════════════════
// Speed is a relative multiplier (like the zoom level), not an absolute
// px/sec — recitation pace varies too much per line-density for a literal
// words-per-minute model to stay accurate anyway.
const AUTOSCROLL_BASE_PXPS = 24;

/* s6: the whole engine lives here now. Until v4_317 / v1_163 each app had its
   own copy and they had drifted: the viewer still added fractional pixels
   (which the browser truncates, so slow speeds stalled), had no frame cap, and
   its speed steps differed. The apps keep only what is theirs: the markup, and
   in the teacher app the quick-form pause (pausedQuickForm). */
const AUTOSCROLL_MIN = 0.1, AUTOSCROLL_MAX = 3.0, AUTOSCROLL_STEP = 0.05;
/* Capped: after the main thread stalls (adding a juz, a long render) the next
   frame used to move by the whole stalled time at once — 30px on a fast
   machine, 150px on a slow one, measured 14 Oct. A capped frame turns that
   jump into a short pause and the scroll carries on evenly. */
const AUTOSCROLL_MAX_FRAME_MS = 50;
/* After a manual scroll: resume once the page has been STILL this long. Was
   1500ms from the last wheel/touchmove event, which in practice was 2–4s —
   trackpad momentum keeps sending wheel events, and a touch fling keeps moving
   with no events at all, so the clock kept restarting (s6). */
const AUTOSCROLL_RESUME_DELAY = 500;
// Then speed eases back in over this long, so the restart is not a lurch.
const AUTOSCROLL_RAMP_MS = 400;
const autoScrollState = {
  active:false,
  speed:1.0,
  rafId:null,
  lastTs:null,
  resumeTimer:null,
  pausedManual:false,    // temporary — clears once the page has been still a moment
  pausedQuickForm:false, // teacher: clears when the mark-mistake form closes
  touching:false,        // a finger is on the page: never resume under it
  jumpUntil:0,           // s23: a jump is scrolling the page; hold until this time
  rampFrom:0,            // performance.now() of the last resume, for the ease-in
};
let _autoScrollAdvancing=false;
let _autoScrollFabIdleTimer=null;

function _isAutoScrollSuspended(){
  if(autoScrollState.jumpUntil){
    if(performance.now() < autoScrollState.jumpUntil) return true;
    // The jump has finished: ease back in, as after a manual scroll.
    autoScrollState.jumpUntil=0;
    autoScrollState.rampFrom=performance.now();
    autoScrollState._acc=0;
  }
  return autoScrollState.pausedManual || autoScrollState.pausedQuickForm;
}
/* s23: a jump (Go to, a tapped mistake, a page number) scrolls the page
   itself. Auto-scroll writing scrollTop every frame cancelled that smooth
   scroll, so with auto-scroll on the jump never arrived. Each app calls this
   when a jump starts (to cover the load) and on every frame of its arrival
   poll; auto-scroll resumes AUTOSCROLL_JUMP_HOLD_MS after the last call. */
const AUTOSCROLL_JUMP_HOLD_MS = 700;
function _autoScrollHoldForJump(ms){
  if(!autoScrollState.active) return;
  const until = performance.now() + (ms || AUTOSCROLL_JUMP_HOLD_MS);
  if(until > autoScrollState.jumpUntil) autoScrollState.jumpUntil = until;
}

function _autoScrollTick(ts){
  if(!autoScrollState.active){ autoScrollState.rafId=null; return; }
  const panel=document.getElementById('pageContent');
  if(panel && autoScrollState.lastTs!=null){
    const dt=Math.min(ts-autoScrollState.lastTs, AUTOSCROLL_MAX_FRAME_MS)/1000;
    if(!_isAutoScrollSuspended()){
      const ramp=Math.min(1, Math.max(0, (ts-autoScrollState.rampFrom)/AUTOSCROLL_RAMP_MS));
      // scrollTop snaps to whole pixels, so adding a fractional amount each
      // frame truncated to zero and the scroll simply stopped — which is why
      // anything below ~1x appeared broken. Bank the remainder instead and
      // apply only whole pixels, so arbitrarily slow speeds still advance.
      autoScrollState._acc = (autoScrollState._acc||0) + AUTOSCROLL_BASE_PXPS*autoScrollState.speed*ramp*dt;
      const _step = Math.trunc(autoScrollState._acc);
      if(_step){ panel.scrollTop += _step; autoScrollState._acc -= _step; }
      _maybeAutoScrollAdvance(panel);
    }
  }
  autoScrollState.lastTs=ts;
  autoScrollState.rafId=requestAnimationFrame(_autoScrollTick);
}

/* s31: keep the screen awake while auto-scroll runs (Screen Wake Lock). The
   browser drops the lock when the tab is hidden, so it is taken again when the
   tab comes back. Released on stop. Where the browser has no wake lock,
   nothing happens and nothing is shown. */
let _asWake = null;
async function _asWakeOn(){
  if(_asWake || !('wakeLock' in navigator) || document.visibilityState!=='visible') return;
  try{
    const w = await navigator.wakeLock.request('screen');
    if(!autoScrollState.active){ w.release().catch(()=>{}); return; }   // stopped while asking
    _asWake = w;
    w.addEventListener('release', ()=>{ if(_asWake===w) _asWake=null; });
  }catch(_){ _asWake = null; }
}
function _asWakeOff(){ const w=_asWake; _asWake=null; if(w) w.release().catch(()=>{}); }
document.addEventListener('visibilitychange', ()=>{
  if(document.visibilityState==='visible' && autoScrollState.active) _asWakeOn();
});

function startAutoScroll(){
  if(autoScrollState.active) return;
  if(!appSettings.autoscrollEnabled){ showToast('Auto-scroll is turned off in Settings'); return; }
  autoScrollState.active=true;
  autoScrollState.lastTs=null;
  autoScrollState.pausedManual=false;
  autoScrollState.pausedQuickForm=false;
  autoScrollState.rampFrom=performance.now();
  _updateAutoScrollUI();
  autoScrollState.rafId=requestAnimationFrame(_autoScrollTick);
  _asWakeOn();
}
function stopAutoScroll(){
  autoScrollState.active=false;
  if(autoScrollState.rafId) cancelAnimationFrame(autoScrollState.rafId);
  autoScrollState.rafId=null;
  clearTimeout(autoScrollState.resumeTimer);
  autoScrollState.pausedManual=false;
  autoScrollState.pausedQuickForm=false;
  autoScrollState.jumpUntil=0;
  _asWakeOff();
  _updateAutoScrollUI();
}
function setAutoScrollSpeed(val){
  autoScrollState.speed=Math.round(Math.max(AUTOSCROLL_MIN,Math.min(AUTOSCROLL_MAX,+val))*100)/100;
  _updateAutoScrollUI();
}
function toggleAutoScroll(){
  if(autoScrollState.active) stopAutoScroll(); else startAutoScroll();
}
function changeAutoScrollSpeed(delta){
  setAutoScrollSpeed(autoScrollState.speed+delta);
}

function _updateAutoScrollUI(){
  const on=autoScrollState.active;
  [document.getElementById('asToggleBtn'), document.getElementById('autoscrollFabBtn')].forEach(btn=>{
    if(!btn) return;
    // The header's button draws its own icon; the floating one (s10) carries
    // the line icon from its markup, so neither is rewritten here any more.
    btn.classList.toggle('active-vc', on);
  });
  // On desktop the speed controls stay put whether or not scrolling is running —
  // they're a setting, and having them appear/disappear made the toolbar jump.
  // On compact screens space is tight, so there they still follow the active state.
  const keepVisible = !document.body.classList.contains('compact-ui');
  ['asSpeedLabel','asSlower','asSlider','asFaster'].forEach(id=>{
    const el=document.getElementById(id);
    if(el) el.style.display = (on||keepVisible) ? '' : 'none';
  });
  const fabSpeed=document.getElementById('autoscrollFabSpeed');
  if(fabSpeed) fabSpeed.style.display=on?'flex':'none';
  // Always two decimals (s10): 1.20x → 1.25x keeps the same number of
  // characters, so the label and everything beside it stop shifting.
  const label=`${autoScrollState.speed.toFixed(2)}x`;
  ['asSpeedLabel','autoscrollFabLabel','asBarSpeed'].forEach(id=>{
    const el=document.getElementById(id); if(el) el.textContent=label;
  });
  const barBtn=document.getElementById('asToggleBtn');
  if(barBtn) barBtn.title=`Auto-scroll · ${label} (a to start/stop, s slower, d faster)`;
  const slider=document.getElementById('asSlider'); if(slider) slider.value=autoScrollState.speed;
  _autoScrollFabTouch();
}

// ── Boundary auto-advance. The mushaf's own infinite-scroll observer appends
// the next juz as the reader (or auto-scroll) nears the bottom; all this needs
// to know is whether more exists, to tell "the end" from "wait a moment".
function _autoScrollAdvance(){
  const maxJuz=_activeJuzs.length?Math.max(..._activeJuzs):1;
  return maxJuz<30;
}

function _maybeAutoScrollAdvance(panel){
  if(_autoScrollAdvancing) return;
  const nearBottom=panel.scrollHeight-panel.scrollTop-panel.clientHeight<40;
  if(!nearBottom) return;
  _autoScrollAdvancing=true;
  Promise.resolve(_autoScrollAdvance()).then(more=>{
    if(!more){
      stopAutoScroll();
      showToast('Reached the end — auto-scroll stopped');
    }
  }).finally(()=>{
    setTimeout(()=>{_autoScrollAdvancing=false;}, 1500);
  });
}

// ── Manual-scroll interrupt: pause at once, resume by itself once the page has
// been still for AUTOSCROLL_RESUME_DELAY. "Still" is judged by the panel's own
// scroll events while paused — auto-scroll is not moving it then, so any scroll
// is the reader's, including momentum after the finger or trackpad lets go.
function _armAutoScrollResume(){
  clearTimeout(autoScrollState.resumeTimer);
  if(autoScrollState.touching) return;            // re-armed on touchend
  autoScrollState.resumeTimer=setTimeout(()=>{
    if(!autoScrollState.pausedManual) return;
    autoScrollState.pausedManual=false;
    autoScrollState.rampFrom=performance.now();
    autoScrollState._acc=0;
  }, AUTOSCROLL_RESUME_DELAY);
}
function _onAutoScrollManualInput(){
  if(!autoScrollState.active) return;
  autoScrollState.pausedManual=true;
  _armAutoScrollResume();
}

/* Floating buttons (s10): the auto-scroll button and the teacher's panel
   button fade back after TZ_FAB_IDLE_MS without the reader touching, scrolling
   or typing, and come back at full strength on the next one. Faded, they
   still work on the first tap. Auto-scroll moving the page is not "use". */
const TZ_FAB_IDLE_MS=3000;
function _tzFabEls(){
  return [document.getElementById('autoscrollFabWrap'), document.getElementById('panelToggleBtn')].filter(Boolean);
}
function _autoScrollFabTouch(){
  const els=_tzFabEls();
  if(!els.length) return;
  els.forEach(el=>el.classList.remove('tz-fab-idle'));
  clearTimeout(_autoScrollFabIdleTimer);
  _autoScrollFabIdleTimer=setTimeout(()=>_tzFabEls().forEach(el=>el.classList.add('tz-fab-idle')), TZ_FAB_IDLE_MS);
}
['pointerdown','keydown','wheel','touchstart'].forEach(ev=>
  document.addEventListener(ev, _autoScrollFabTouch, {passive:true, capture:true}));
document.addEventListener('DOMContentLoaded', _autoScrollFabTouch);

document.addEventListener('DOMContentLoaded', ()=>{
  const panel=document.getElementById('pageContent');
  if(panel){
    panel.addEventListener('wheel', _onAutoScrollManualInput, {passive:true});
    panel.addEventListener('touchmove', _onAutoScrollManualInput, {passive:true});
    panel.addEventListener('touchstart', ()=>{ autoScrollState.touching=true; }, {passive:true});
    const lift=()=>{ autoScrollState.touching=false; if(autoScrollState.pausedManual) _armAutoScrollResume(); };
    panel.addEventListener('touchend', lift, {passive:true});
    panel.addEventListener('touchcancel', lift, {passive:true});
    // While paused nothing of ours moves the page, so a scroll is the reader's
    // momentum: keep waiting until it settles.
    panel.addEventListener('scroll', ()=>{ if(autoScrollState.active && autoScrollState.pausedManual) _armAutoScrollResume(); }, {passive:true});
  }
  const fabWrap=document.getElementById('autoscrollFabWrap');
  if(fabWrap) fabWrap.addEventListener('click', _autoScrollFabTouch);
  // Hard-stop on any modal/overlay open — these pull attention away for long
  // enough that silently resuming afterwards risks the page having scrolled
  // away from what the person's actually looking at. Watches every existing
  // .modal-bg/.sessions-overlay generically, so new ones need no extra wiring.
  const modalObserver=new MutationObserver(muts=>{
    muts.forEach(m=>{
      if(m.attributeName==='class' && m.target.classList.contains('open') && autoScrollState.active){
        stopAutoScroll();
      }
    });
  });
  document.querySelectorAll('.modal-bg, .sessions-overlay').forEach(el=>{
    modalObserver.observe(el, {attributes:true, attributeFilter:['class']});
  });
});

// ═══════════════════════════════════════════════════════════════════
// INFINITE SCROLL — the 3-juz window (s6, shared by both apps)
// ═══════════════════════════════════════════════════════════════════
function _enforceMaxJuzLimit(contentEl, appendMode) {
  if (_activeJuzs.length > 3) {
    // _activeJuzs is always ascending regardless of growth direction, so array
    // shape can't tell us which end just grew — use appendMode instead.
    if (appendMode === 'prepend') {
      _removeJuzFromDOM(contentEl, _activeJuzs.pop(), 'bottom');
    } else if (appendMode === 'append') {
      _removeJuzFromDOM(contentEl, _activeJuzs.shift(), 'top');
    }
  }
}

function _removeJuzFromDOM(contentEl, juzToRemove, position) {
  const startPage = mzJuzPages()[juzToRemove-1];
  const endPage = mzJuzEnd(juzToRemove);
  const pagesToRemove = [];
  contentEl.querySelectorAll('.mushaf-page').forEach(el => {
    const match = el.id.match(/^pg-(\d+)$/);
    if (match) {
      const pNum = parseInt(match[1]);
      if (pNum >= startPage && pNum <= endPage) pagesToRemove.push(el);
    }
  });
  if (position === 'top') {
    // Measured first, removed after, and the new position is SET, not
    // subtracted. The old loop read a rect between removals, forcing a layout
    // per page; Chrome's own scroll anchoring moved scrollTop at each of those,
    // and `scrollTop -= removedHeight` then moved it again — the view flashed
    // ~20 pages back for a frame (measured 14 Oct). An absolute position is
    // right whether or not the browser has already corrected (Safari has no
    // scroll anchoring), the same as the prepend path.
    let removedHeight = 0;
    pagesToRemove.forEach(el => {
      removedHeight += el.getBoundingClientRect().height;
      removedHeight += parseInt(window.getComputedStyle(el).marginBottom || 0);
    });
    const keepTop = contentEl.scrollTop - removedHeight;
    pagesToRemove.forEach(el => el.remove());
    contentEl.scrollTop = keepTop;
  } else {
    pagesToRemove.forEach(el => el.remove());
  }
  // Keep pageVerses in sync with what's actually in the DOM — otherwise
  // navigateToVerse's "already loaded" check can claim a verse is present
  // when its page was just evicted, causing the scroll poll to spin forever.
  pageVerses = pageVerses.filter(v => v.juz_number !== juzToRemove);
}

/* The reserved height for off-screen pages (content-visibility, see the CSS
   "OFF-SCREEN MUSHAF PAGES" in the shared stylesheet). Read from a page on
   screen, which is rendered, so it is the real height at the current zoom. */
function _syncMushafPageBlockSize(contentEl){
  const panel = contentEl || document.getElementById('pageContent');
  if(!panel) return;
  const pr = panel.getBoundingClientRect();
  const pages = panel.querySelectorAll('.mushaf-page[id^="pg-"]:not([data-rendered="placeholder"])');
  for(const el of pages){
    const r = el.getBoundingClientRect();
    if(r.bottom < pr.top || r.top > pr.bottom) continue;
    if(r.height > 100) panel.style.setProperty('--tz-pg-h', Math.round(r.height) + 'px');
    return;
  }
}

/* Fit (View → Text size, and the compact menu): the page fills the width of
   the reading area. s9: was "fit the whole page to the screen height", which
   left wide white margins on any landscape screen; a page at 100% of the
   panel's inner width is exactly zoom level (100 − base) / step = 8. Was a
   separate copy in each app. */
function fitMushafToScreen(){
  if(!document.getElementById('pageContent')) return;
  if(!document.querySelector('.mushaf-page.mushaf-fixed')){ showToast('Load the Mushaf first'); return; }
  mushafZoomLevel = Math.round((100 - MUSHAF_ZOOM_BASE_PCT) / MUSHAF_ZOOM_STEP_PCT);
  applyMushafZoomToDOM(computeMushafZoomMetrics());
  showToast('Fit to width ✓');
}

function reapplyMushafZoomOnResize(){
  if(viewMode!=='mushaf') return;
  applyMushafZoomToDOM(computeMushafZoomMetrics());
}

 // cached DB connection

// A version bump can BLOCK: if another tab still holds the database open at the
// old version, onupgradeneeded never fires and the promise never settles — the
// app then hangs on "Loading Juz…" forever with no error. The cache is an
// optimisation, never a dependency, so give up quickly and run without it.
const QC_OPEN_TIMEOUT_MS = 3000;

// ── Persistent page → first-verse index ───────────────────────────
// pageForVerse() is a linear approximation and _versePageMap only knows pages
// fetched in THIS session, so page-based ranges were approximate far more often
// than they needed to be. Every page we cache already carries its verse list,
// so the exact first verse of that page is free — we just weren't keeping it.
//
// This index survives reloads in the `meta` store (604 entries, a few KB) and
// fills in opportunistically: any page fetched, cached, or background-prefetched
// contributes its own entry. Nothing extra is downloaded for it.
const _pageFirstVerse = new Map();

async function qcMetaGet(key){
  try{
    const db = await qcOpen();
    return new Promise(res=>{
      const tx = db.transaction('meta','readonly');
      const rq = tx.objectStore('meta').get(key);
      rq.onsuccess = ()=>res(rq.result||null);
      rq.onerror   = ()=>res(null);
    });
  }catch{ return null; }
}

async function qcMetaPut(key, value){
  try{
    const db = await qcOpen();
    return new Promise(res=>{
      const tx = db.transaction('meta','readwrite');
      tx.objectStore('meta').put({key, value});
      tx.oncomplete = ()=>res(true);
      tx.onerror    = ()=>res(false);
    });
  }catch{ return false; }
}

async function loadPageIndex(){
  const rec = await qcMetaGet('pageIndex');
  if(rec?.value) Object.entries(rec.value).forEach(([p,k])=>_pageFirstVerse.set(+p,k));
  // Any pages already cached but not yet indexed (e.g. cached by an older build)
  // get picked up the next time they're read through fetchPageCached.
}

function notePageFirstVerse(pageNum, verses){
  if(!verses?.length) return;
  const k = verses[0].verse_key;
  if(!k || _pageFirstVerse.get(pageNum)===k) return;
  _pageFirstVerse.set(pageNum, k);
  _pageIndexDirty = true;
  clearTimeout(notePageFirstVerse._t);
  notePageFirstVerse._t = setTimeout(flushPageIndex, 2000);   // batch bursts of prefetch
}

async function flushPageIndex(){
  if(!_pageIndexDirty) return;
  _pageIndexDirty = false;
  await qcMetaPut('pageIndex', Object.fromEntries(_pageFirstVerse));
}


// Fetch multiple pages with concurrency limit — returns array in same order as input
// 30: a juz at once. Eight at a time made a new device wait four times over before the first page.
async function fetchPagesCached(pageNums, concurrency=30){
  const results = new Array(pageNums.length);
  let next = 0;
  async function worker(){
    while(next < pageNums.length){
      const i = next++;
      results[i] = await fetchPageCached(pageNums[i]);
    }
  }
  await Promise.all(Array.from({length: Math.min(concurrency, pageNums.length)}, worker));
  return results;
}

// Load QCF V2 per-page fonts from the Quran Foundation CDN
/* ── THE MUSHAF'S OWN FILES (s37) ────────────────────────────────────
   Page words, lines, tajweed rules and page fonts come from this site:
     /app/shared/mushaf/madinah/p<page>.json        built by scripts/mushaf/build_mushaf.py
     /app/shared/mushaf/madinah/fonts/p<page>.woff2 King Fahd Complex V2 page fonts
   Quran.com, which the apps used before and which is retiring its open API,
   is only asked when one of our files cannot be had.
   The files are kept by browsers for a year (public/_headers), so raise
   MUSHAF_TAG when they are rebuilt, and QC_VERSION in the three pages. */
const MUSHAF_DIR = '/app/shared/mushaf/madinah/';
const MUSHAF_TAG = '?v=3';       // the page files
const MUSHAF_FONT_TAG = '?v=1';  // the fonts, on their own: they did not change when the pages did (s38)
const mushafPageUrl = p => `${MUSHAF_DIR}p${p}.json${MUSHAF_TAG}`;
const mushafFontUrl = p => `${MUSHAF_DIR}fonts/p${p}.woff2${MUSHAF_FONT_TAG}`;
const mushafPageBackupUrl = p =>
  `https://api.quran.com/api/v4/verses/by_page/${p}?words=true&word_fields=text_uthmani,char_type_name,code_v2,line_number,v2_page,page_number&per_page=50&fields=text_uthmani,text_uthmani_tajweed,juz_number,page_number,rub_el_hizb_number,ruku_number`;
const mushafFontBackupUrl = p => `https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/p${p}.woff2`;

// The verses of one page. Throws when neither place has them, so an empty
// answer is never kept as if it were the page.
async function fetchMushafPage(p){
  let err;
  for(const url of [mushafPageUrl(p), mushafPageBackupUrl(p)]){
    try{
      const r = await fetch(url);
      if(!r.ok) throw new Error(`page ${p}: ${r.status}`);
      const d = await r.json();
      if(d.verses && d.verses.length) return d.verses;
      throw new Error(`page ${p}: empty`);
    }catch(e){ err = err || e; }
  }
  throw err;
}

const _qcfLoading = new Map();   // page → its load under way, so asking twice loads once
const _qcfHeld = new Map();      // page → its font, here but not given to the document yet
let _ownFontMisses = 0;          // our copies missing in a row: after three, go straight to the backup
// Ask the document, not our own bookkeeping: check() is the only thing that
// knows whether THIS document can actually render the face.
const _qcfReady = pg => loadedQcfFonts.has(`qcf-p${pg}-v2`) && document.fonts.check(`12px 'qcf-p${pg}-v2'`);
function _qcfGet(pg){
  if(_qcfReady(pg) || _qcfHeld.has(pg)) return;
  if(!_qcfLoading.has(pg)) _qcfLoading.set(pg, _loadQcfFont(pg, `qcf-p${pg}-v2`).finally(()=>_qcfLoading.delete(pg)));
  return _qcfLoading.get(pg);
}
/* Giving the document a font makes the browser lay out every loaded page again,
   and ten fonts given together cost the same as one. So they go in together:
   one at a time, as they arrived, made auto-scroll jerk while a juz loaded. */
function _qcfRelease(){
  for(const [pg, ff] of _qcfHeld){ document.fonts.add(ff); loadedQcfFonts.add(`qcf-p${pg}-v2`); }
  _qcfHeld.clear();
}
async function loadQcfFonts(pages){
  await Promise.all(pages.map(_qcfGet));
  if(pages.some(pg => _qcfHeld.has(pg))) _qcfRelease();
}

/* The pages of a juz that are not on the screen yet: nearest first, four at a
   time, so the next page is not held up by the twenty after it. Their fonts go
   in while the page stands still. While it moves they wait until all have come,
   or until one of those pages is nearly in view. */
let _qcfQuiet = 0, _qcfTick = 0, _mzMovedAt = -1e9;
async function loadQcfFontsQuietly(pages){
  _qcfQuiet++;
  if(!_qcfTick) _qcfTick = setInterval(_qcfWatch, 200);
  let i = 0;
  await Promise.all(Array.from({length: 4}, async()=>{
    while(i < pages.length){ const pg = pages[i++]; if(_juzStillOpen(pg)) await _qcfGet(pg); }
  }));
  _qcfQuiet--;
}
function _qcfWatch(){
  if(!_qcfQuiet){ clearInterval(_qcfTick); _qcfTick = 0; _qcfRelease(); return; }
  if(!_qcfHeld.size) return;
  if(performance.now() - _mzMovedAt > 300){ _qcfRelease(); return; }
  const pr = document.getElementById('pageContent')?.getBoundingClientRect();
  for(const pg of pr ? _qcfHeld.keys() : []){
    const r = document.getElementById(`pg-${pg}`)?.getBoundingClientRect();
    if(r && r.bottom > pr.top - pr.height && r.top < pr.bottom + pr.height){ _qcfRelease(); return; }
  }
}
// False once the reader has gone to another juz: the rest of the old one is not fetched.
function _juzStillOpen(pg){
  if(typeof _activeJuzs === 'undefined' || !_activeJuzs.length) return true;
  return pg >= JUZ_PAGES[Math.min(..._activeJuzs)-1] - 1 && pg <= (JUZ_PAGES[Math.max(..._activeJuzs)] || 605);
}

/* The fonts of a juz about to be drawn. Opening one waits for the page being
   opened and the next; a juz added above or below is off the screen, so it
   waits for none. at: the page the reader is going to. */
async function mzJuzFonts(pages, mode, at, start, end){
  if(mode === 'prepend') at = end;
  const list = pages.filter(p => p >= start-1 && p <= end+1)
    .sort((a,b) => Math.abs(a-at) - Math.abs(b-at) || b-a);   // next page before the one behind
  const now = mode === 'replace' ? 2 : 0;
  if(now) await mzLoadFonts(list.slice(0, now));
  mzLoadFonts(list.slice(now), true).catch(()=>{});
  setTimeout(_mzAhead, 4000);
}

/* ── THE NEXT JUZ, FETCHED EARLY ──
   Within eight pages of the end of what is loaded (or of its start, going up),
   the words and fonts of the juz that comes next are put in the browser's
   store, two at a time, so that it is added without waiting for the network.
   Not with data saver on. Only the Madinah pages have a font each. */
const AHEAD_PAGES = 8;
const _aheadDone = new Set();
let _aheadAt = 0, _aheadTimer = 0;
async function _mzAhead(){
  if(typeof _activeJuzs === 'undefined' || !_activeJuzs.length || mzIsIndoPak() || (window.TehfizTajweed && TehfizTajweed.on())) return;
  if(navigator.onLine === false || navigator.connection?.saveData) return;
  const pg = +(_posNavTopPage()?.id.slice(3) || 0);
  if(!pg) return;
  const up = pg < _aheadAt, lo = Math.min(..._activeJuzs), hi = Math.max(..._activeJuzs);
  _aheadAt = pg;
  const juz = !up && hi < 30 && mzJuzEnd(hi) - pg <= AHEAD_PAGES ? hi + 1
            : up && lo > 1 && pg - JUZ_PAGES[lo-1] <= AHEAD_PAGES ? lo - 1 : 0;
  if(!juz || _aheadDone.has(juz)) return;
  _aheadDone.add(juz);
  const list = [];
  for(let p = JUZ_PAGES[juz-1]; p <= Math.min(604, mzJuzEnd(juz) + 1); p++) list.push(p);   // a juz can end on the next one's first page
  if(juz < lo) list.reverse();
  let i = 0;
  await Promise.all([0, 1].map(async()=>{
    while(i < list.length){
      const p = list[i++];
      try{
        await fetchPageCached(p);
        if(!_qcfReady(p) && !_qcfHeld.has(p)) await (await fetch(mushafFontUrl(p), {priority: 'low'})).arrayBuffer();
      }catch{ _aheadDone.delete(juz); return; }
    }
  }));
}
document.addEventListener('DOMContentLoaded', ()=>{
  document.getElementById('pageContent')?.addEventListener('scroll', ()=>{
    _mzMovedAt = performance.now();
    if(!_aheadTimer) _aheadTimer = setTimeout(()=>{ _aheadTimer = 0; _mzAhead(); }, 1000);
  }, {passive: true});
});
async function _loadQcfFont(pg, fname){
  const own = _ownFontMisses < 3;
  for(const url of own ? [mushafFontUrl(pg), mushafFontBackupUrl(pg)] : [mushafFontBackupUrl(pg)]){
    try{
      const ff=new FontFace(fname,`url('${url}')`);
      ff.display='block';
      await ff.load();
      _qcfHeld.set(pg, ff);
      if(own) _ownFontMisses = url.startsWith(MUSHAF_DIR) ? 0 : _ownFontMisses+1;
      return;
    }catch(e){ if(!url.startsWith(MUSHAF_DIR)) console.warn(`QCF font p${pg} failed:`,e); }
  }
}

/* ── WHICH MUSHAF IS ON THE PAGE (s40) ───────────────────────────────
   Madinah (604 pages, one font a page) or one of three IndoPak prints. Their
   files are /app/shared/mushaf/indopak/, built by scripts/mushaf/
   build_indopak.py: text.json (the words of all 6236 ayahs), one small file a
   print (which words are on which line) and one font. About half a megabyte
   in all, kept on the device after the first time.

   THE RULE: only what is SEEN follows the mushaf chosen: the pages, their
   numbers, the page box, juz to open, page jumps, printing. Everything that is
   COUNTED or SAVED by page (strength, the memorisation map, reports, the range
   picker) stays on Madinah pages through JUZ_PAGES, PAGE_FIRST_VERSE_ABS and
   pageForVerse, so students compare alike. For what is seen use mz... below:
     mzPages()            pages in it              mzJuzPages()   first page of each juz
     mzJuzEnd(j)          last page of a juz       mzPageOfVerse(s, a)
     mzJuzForVerse(s, a)  the juz whose pages it is on (IndoPak juz 7, 11, 14,
                          20, 21 and 23 start an ayah or a few from Madinah's)
     mzMadinahPage(p)     the Madinah page where page p begins
     mzFetchPages(list)   the words, in the shape of fetchPagesCached
     mzLoadFonts(list)    the fonts those pages need
     mzPageLines(p)       null for Madinah; else each line of the page
   Word numbers are the same in every mushaf, so mistakes, spots and marks sit
   on the right word whichever is shown.

   Who chose: TehfizMushaf.source, set by the teacher's app, says which mushaf
   the open student reads; without it, 'tehfiz_mushaf' of this person. */
const INDOPAK_DIR = '/app/shared/mushaf/indopak/';
const INDOPAK_TAG = '?v=1';          // raise when the files are rebuilt
const INDOPAK_FONT = 'TehfizIndoPak';
/* no: the number printed on the first page. The Taj 16-line print numbers
   Al-Fatihah 2 (seen on its pages 543 and 544; it has 549 for our 548). The other
   two also have one number more than pages (611 and 848), so the same is taken.
   Inside the app pages still count from 1: mzNo gives the number to show,
   mzFromNo reads one that was typed.
   em: how wide a full line is. open: the text's size on pages 1 and 2 (s41), so the longest line fits the window. */
const MUSHAFS = {
  madinah: { pages: 604, lines: 15, juz: JUZ_PAGES },
  q15: { pages: 610, no: 2, lines: 15, em: 19, open: 1.26, print: 'Qudratullah', juz: [1,22,42,62,82,102,122,142,162,182,202,222,242,262,282,302,322,342,362,382,402,422,442,462,482,502,522,542,562,586] },
  t16: { pages: 548, no: 2, lines: 16, em: 19.2, open: 1.08, print: 'Taj Company', juz: [1,20,38,56,74,92,110,128,146,164,182,200,218,236,254,272,290,308,326,344,362,380,398,416,434,452,470,488,508,528] },
  t13: { pages: 847, no: 2, lines: 13, em: 15.7, open: 1.05, print: 'Taj Company', juz: [1,28,56,84,112,140,168,196,224,252,280,308,336,364,392,420,448,476,504,532,558,586,612,640,666,696,726,756,786,818] },
};
let _mzId = 'madinah';
const _ipSets = {};                  // print → its lines, once read
let _ipWords = null, _ipFirst = null; // each ayah's words; the number of its first word among all
let _ipFontLoad = null;
const mzId = () => _mzId;
const mzIsIndoPak = () => _mzId !== 'madinah';
const mzPages = () => MUSHAFS[_mzId].pages;
const mzNo = p => p + (MUSHAFS[_mzId].no || 1) - 1;
const mzFromNo = n => parseInt(n, 10) - (MUSHAFS[_mzId].no || 1) + 1;
const mzJuzPages = () => MUSHAFS[_mzId].juz;
const mzJuzEnd = j => j < 30 ? mzJuzPages()[j] - 1 : mzPages();
function mzJuzOfPage(p){ const J = mzJuzPages(); for(let j = 29; j > 0; j--) if(p >= J[j]) return j + 1; return 1; }

async function _ipFile(name){
  const key = 'indopak:' + name, tag = INDOPAK_TAG;
  const kept = await qcMetaGet(key);
  if(kept?.value?.tag === tag) return kept.value.data;
  const r = await fetch(`${INDOPAK_DIR}${name}.json${tag}`);
  if(!r.ok) throw new Error(`IndoPak ${name}: ${r.status}`);
  const data = await r.json();
  qcMetaPut(key, {tag, data});
  return data;
}
/* Reads what this mushaf needs. Safe to call again; must be awaited before
   any mz function that asks where an ayah is. */
const _ipReading = {};
function mzReady(id = _mzId){
  if(id === 'madinah' || (_ipSets[id] && _ipWords)) return Promise.resolve();
  if(!_ipReading[id]) _ipReading[id] = (async()=>{
    const [set, text] = await Promise.all([_ipFile(id), _ipWords ? null : _ipFile('text')]);
    if(text && !_ipWords){
      const words = text.v.map(x => x.split('|')), first = new Array(words.length + 1);
      for(let i = 0, n = 1; i <= words.length; i++){ first[i] = n; n += i < words.length ? words[i].length : 0; }
      _ipFirst = first; _ipWords = words;
    }
    _ipSets[id] = _ipParse(set);
  })().finally(()=>{ delete _ipReading[id]; });
  return _ipReading[id];
}
/* A page is a string of lines: "s" surah name, "S" surah name with the basmala
   beside it, "b" basmala, "9" nine words, "c9" centred, "9~94" at 94% width. */
function _ipParse(set){
  const start = [], lines = [];
  let n = 1;
  set.p.forEach((str, i)=>{
    start[i] = n;
    lines[i] = str.split(' ').map(x=>{
      if(x === 's' || x === 'S' || x === 'b') return {k: x, at: n};
      const m = /^(c?)(\d+)(?:~([\d.]+))?$/.exec(x), l = {k: 't', at: n, n: +m[2], c: !!m[1], z: m[3] ? +m[3] / 100 : 1};
      n += l.n;
      return l;
    });
  });
  start.push(n);
  return {start, lines};
}
function _ipAyahOf(tok){              // 1..6236: the ayah this word is in
  let lo = 0, hi = 6235;
  while(lo < hi){ const m = (lo + hi + 1) >> 1; if(_ipFirst[m] <= tok) lo = m; else hi = m - 1; }
  return lo + 1;
}
function _ipPageOf(tok){
  const a = _ipSets[_mzId].start;
  let lo = 0, hi = a.length - 2;
  while(lo < hi){ const m = (lo + hi + 1) >> 1; if(a[m] <= tok) lo = m; else hi = m - 1; }
  return lo + 1;
}
const _ipThere = () => mzIsIndoPak() && _ipSets[_mzId] && _ipWords;
function mzPageOfVerse(surah, ayah, end){   // end: the page its last word is on
  if(!mzIsIndoPak()) return pageForVerse(surah, ayah);
  if(_ipThere()){ const abs = absVerse(surah, ayah); return _ipPageOf(end ? _ipFirst[abs] - 1 : _ipFirst[abs - 1]); }
  // Asked before the files are read: near enough, by the place within the juz.
  const p = pageForVerse(surah, ayah), j = juzOfPage(p), J = JUZ_PAGES[j-1], M = mzJuzPages()[j-1];
  return Math.min(mzJuzEnd(j), M + Math.floor((p - J) * (mzJuzEnd(j) - M + 1) / 20));
}
function mzJuzForVerse(surah, ayah){
  return mzIsIndoPak() ? mzJuzOfPage(mzPageOfVerse(surah, ayah)) : juzForVerse(surah, ayah);
}
function mzMadinahPage(p){
  return _ipThere() ? pageForAbs(_ipAyahOf(_ipSets[_mzId].start[p-1])) : p;
}
const mzPageName = p => (mzIsIndoPak() ? 'IndoPak page ' : 'Mushaf page ') + mzNo(p);
/* The IndoPak page being read, as whole ayahs, for the range picker; null on
   the Madinah mushaf, whose pages it has already. */
function mzShownPage(){
  const p = mzFromNo((document.getElementById('jumpPageInput') || {}).value);
  if(!_ipThere() || !(p >= 1 && p <= mzPages())) return null;
  const set = _ipSets[_mzId];
  let a = _ipAyahOf(set.start[p-1]); const z = _ipAyahOf(set.start[p] - 1);
  if(a < z && _ipFirst[a-1] < set.start[p-1]) a++;
  return {page: mzNo(p), a, z};
}
/* Goes to a page named in a plan or on the map: always a Madinah page. */
function mzGoMadinahPage(p){
  if(!mzIsIndoPak()) return window.jumpToPageFromInput(p);
  const v = verseFromAbs(PAGE_FIRST_VERSE_ABS[p-1]);
  return v && window.navigateToVerse(v.surah, v.ayah, null);
}
/* The ayahs that begin on page p, with the words, tajweed and numbers of our
   Madinah files and this print's letters, page and line on each word. Copies:
   the Madinah pages kept in memory and on the device are never changed. */
async function _ipPage(p){
  const set = _ipSets[_mzId], from = set.start[p-1], to = set.start[p];
  let a = _ipAyahOf(from); if(_ipFirst[a-1] < from) a++;
  const z = _ipAyahOf(to - 1);
  if(a > z) return {page: p, verses: [], hizbByVerse: {}};
  const src = [];
  for(let q = pageForAbs(a); q <= pageForAbs(z); q++) src.push(q);
  const byKey = {};
  (await Promise.all(src.map(q => fetchPageCached(q)))).forEach(r => r.verses.forEach(v => { byKey[v.verse_key] = v; }));
  const verses = [], juz = mzJuzOfPage(p);
  for(let i = a; i <= z; i++){
    const o = verseFromAbs(i), v = byKey[`${o.surah}:${o.ayah}`], text = _ipWords[i-1];
    if(!v) throw new Error(`ayah ${o.surah}:${o.ayah} missing`);
    let tok = _ipFirst[i-1];
    const words = v.words.map((w, k)=>{
      const at = _ipPlace(set, tok++, p);
      return {...w, code_v2: text[k], ip: text[k], page_number: at[0], v2_page: at[0], line_number: at[1]};
    });
    verses.push({...v, page_number: p, juz_number: juz, words});
  }
  return {page: p, verses, hizbByVerse: {}};   // the quarter discs are the Madinah print's
}
function _ipPlace(set, tok, p){       // [page, line], from page p on
  while(tok >= set.start[p]) p++;
  const L = set.lines[p-1];
  for(let i = 0; i < L.length; i++) if(L[i].k === 't' && tok < L[i].at + L[i].n) return [p, i + 1];
  return [p, L.length];
}
async function mzFetchPages(pages){
  if(!mzIsIndoPak()) return fetchPagesCached(pages);
  await mzReady();
  setTimeout(_ipKeepOffline, 5000);
  return Promise.all(pages.map(_ipPage));
}
function mzLoadFonts(pages, quietly){
  if(!mzIsIndoPak()) return quietly ? loadQcfFontsQuietly(pages) : loadQcfFonts(pages);
  if(!_ipFontLoad){
    const ff = new FontFace(INDOPAK_FONT, `url('${INDOPAK_DIR}font.woff2${INDOPAK_TAG}')`);
    ff.display = 'block';
    _ipFontLoad = ff.load().then(()=>{ document.fonts.add(ff); }, e=>{ _ipFontLoad = null; console.warn('IndoPak font failed:', e); });
  }
  return _ipFontLoad;
}
function mzPageLines(p){ return _ipThere() ? _ipSets[_mzId].lines[p-1] : null; }
const mzFontFamily = v2page => mzIsIndoPak() ? `'${INDOPAK_FONT}','UthmanicHafs',serif` : `'qcf-p${v2page}-v2','UthmanicHafs',serif`;
/* Pages 1 and 2 of an IndoPak print: the text in an arched window cut out of a
   page full of arabesque (TehfizOrnament.openSvg), not the round medallion. */
function mzOpeningArt(){
  const O = window.TehfizOrnament;
  return !O ? '' : mzIsIndoPak() && O.openSvg ? O.openSvg() : O.shamsaSvg();
}
/* On the page element: how many rows it has and how wide the letters run. A
   line is 18.96em of the page's own type inside the Illuminated frame, the
   narrowest of the three; em is what a full line needs, spaces of .2em included. */
const mzPageClass = p => mzIsIndoPak() ? ` mz-ip${p <= 2 ? ' mz-ip-open' : ''}` : '';
const mzPageVars = () => mzIsIndoPak() ? `--ip-n:${MUSHAFS[_mzId].lines};--ip-em:${(18.9 / MUSHAFS[_mzId].em).toFixed(4)}em;--ip-open:${MUSHAFS[_mzId].open}em;` : '';
const _ipBanner = (n, extra) => `<div class="msl msl-surah-header${extra ? ' msl-sh-b' : ''}" data-surah="${n}"><div class="msl-surah-ornament">${!extra && window.TehfizOrnament ? TehfizOrnament.cartSvg() : ''}${surahBannerInner(n)}${extra ? `<span class="msl-ip-bsm">${IP_BASMALA}</span>` : ''}</div></div>`;
const IP_BASMALA = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ';
/* A line that holds a surah's name or the basmala. */
function mzHeadHtml(L){
  if(L.k === 'b') return `<div class="msl msl-basmala"><span class="msl-ip-bsm">${IP_BASMALA}</span></div>`;
  return _ipBanner(verseFromAbs(_ipAyahOf(L.at)).surah, L.k === 'S');
}
/* The sign that ends an ayah. In the font the circle, its number and the pause
   signs over it are one word: the signs are as large as those inside a line and
   two of them push the circle down below the line. So the circle is set alone
   and each sign is put over it (s41): smaller, the first nearest the circle.
   [width, height] of each sign's drawing in the font, in em. */
const IP_SIGNS = {'\u0615':[.254,.27],'\u06da':[.299,.341],'\u06d9':[.304,.313],'\u08d6':[.241,.307],'\u06e2':[.154,.402],'\u06d6':[.373,.309],
  '\u0617':[.19,.338],'\u08d5':[.323,.235],'\u08d7':[.218,.33],'\u08de':[.47,.318],'\u06d8':[.33,.279],'\u06db':[.236,.198],'\u0614':[.496,.144],
  '\u08df':[.627,.46],'\u08db':[.81,.32],'\u08dd':[.67,.374]};
const IP_SIGN_EM = .72;                    // beside the letters' 1em
function mzEndHtml(code, ayah){
  const latin = typeof appSettings !== 'undefined' && appSettings.latinNumerals, k = latin ? 1.5 : 1;
  const signs = [...code].filter(c => IP_SIGNS[c]);
  let ring = [...code].filter(c => !IP_SIGNS[c]).join('');
  if(latin) ring = ring.replace(/[٠-٩]/g, '');
  /* The circle is .69em wide, from .125em under the line to .565em over it. Its
     middle stays where it is at 1em however large it is drawn. */
  let up = .22 + .345 * k + .07;
  const over = signs.map(c => {
    const [w, h] = IP_SIGNS[c], at = `left:${((.345 * k) / IP_SIGN_EM - w / 2).toFixed(3)}em;top:${(-up / IP_SIGN_EM).toFixed(3)}em`;
    up += h * IP_SIGN_EM + .05;
    return `<b style="${at}">${c}</b>`;
  }).join('');
  return `<span class="ip-end${latin ? ' ip-end-latin' : ''}">${over}<span class="ip-ring">${ring}</span>${latin ? `<i class="n${String(ayah).length}"><u>${ayah}</u></i>` : ''}</span>`;
}

/* An IndoPak page is put together from the words of our Madinah files, so with
   those 604 small files (about 2 MB) kept on the device the whole of it opens
   without a connection. The teacher's app keeps them already. Once, quietly. */
let _ipKeeping = false;
async function _ipKeepOffline(){
  if(_ipKeeping || !mzIsIndoPak() || navigator.onLine === false) return;
  // The line files of all three prints (12 KB), so switching works offline too.
  Promise.all(['q15', 't16', 't13'].filter(id => !_ipSets[id]).map(id => mzReady(id))).catch(()=>{});
  if(typeof startBackgroundPrefetch === 'function') return;   // the teacher app fetches the pages itself
  if(navigator.connection && navigator.connection.saveData) return;
  _ipKeeping = true;
  try{
    if((await qcMetaGet('allPages'))?.value === QC_VERSION) return;
    for(let p = 1; p <= 604; p += 4){
      await Promise.all([p, p+1, p+2, p+3].map(fetchPageCached));
      await new Promise(r => setTimeout(r, 60));
    }
    await qcMetaPut('allPages', QC_VERSION);
  }catch(e){ /* the rest next time */ }
  finally{ _ipKeeping = false; }
}

/* ── staying on the same word ──
   A page of one print holds other lines than a page of the next, so the place
   is kept by the WORD at the top of the screen and how far down it is. Going
   on to a third print, or back, without scrolling starts from that same word,
   or each change would drift by part of a line. */
let _mzLast = null;                  // {at, off}: the word last put in place, and the height it got
const _mzWordAt = el => ({ s: +(el.dataset.surah || el.dataset.s), a: +(el.dataset.ayah || el.dataset.a), pos: +el.dataset.pos });
const _mzWordEl = w => document.querySelector(`#pageContent .qcf-word[data-surah="${w.s}"][data-ayah="${w.a}"][data-pos="${w.pos}"],#pageContent .qcf-word[data-s="${w.s}"][data-a="${w.a}"][data-pos="${w.pos}"]`);
function _mzCapture(){
  const pc = document.getElementById('pageContent');
  if(!pc || !pc.offsetParent) return null;
  if(_mzLast){                       // still where it was put: nobody scrolled
    const el = _mzWordEl(_mzLast.at);
    if(el && Math.abs(el.getBoundingClientRect().top - pc.getBoundingClientRect().top - _mzLast.off) < 6) return _mzLast.at;
  }
  const c = _tzCaptureWordAnchor();
  return c ? { ..._mzWordAt(c.el), off: c.off } : null;
}
function mzPageOfWord(w){            // the page this word is on, in the mushaf shown
  if(_ipThere()) return _ipPageOf(_ipFirst[absVerse(w.s, w.a) - 1] + w.pos - 1);
  return mzPageOfVerse(w.s, w.a);
}
/* Puts the word back where it was. Pages above it may still be drawn or change
   height, so it is measured every frame until it has stayed put; the reader's
   own scroll, tap or key ends it. upgrade(p): draw a page that is only a blank. */
function mzPlaceWord(at, upgrade){
  const pc = document.getElementById('pageContent');
  if(!pc) return Promise.resolve(false);
  return new Promise(done => {
    const t0 = performance.now(); let still = 0, stop = false;
    const halt = () => { stop = true; }, EV = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    EV.forEach(e => window.addEventListener(e, halt, { passive: true, capture: true }));
    let told = 0;
    const save = () => { const el = _mzWordEl(at); if(el) _mzLast = { at, off: el.getBoundingClientRect().top - pc.getBoundingClientRect().top }; };
    const tell = ok => { if(ok) save(); if(!told){ told = performance.now(); done(ok); } };
    const end = ok => { EV.forEach(e => window.removeEventListener(e, halt, { capture: true })); tell(ok); };
    (function step(){
      if(stop) return end(!!told);
      const now = performance.now();
      // Shown as soon as it has settled; watched for a second more, as the
      // pages above and below are still being filled in.
      if(told && (now - told > 1200 || autoScrollState.active)) return end(true);
      if(!told && typeof _autoScrollHoldForJump === 'function') _autoScrollHoldForJump(600);
      const el = _mzWordEl(at), late = now - t0 > 5000;
      if(!el){
        if(late || told) return end(false);
        const p = mzPageOfWord(at);
        [p, p + 1, p - 1].forEach(q => { const e = document.getElementById('pg-' + q); if(e && e.dataset.rendered === 'placeholder' && upgrade) upgrade(q); });
        return requestAnimationFrame(step);
      }
      const d = el.getBoundingClientRect().top - pc.getBoundingClientRect().top - at.off, was = pc.scrollTop;
      if(Math.abs(d) > .5) pc.scrollTop = was + d;
      still = Math.abs(d) <= 1.5 ? still + 1 : Math.abs(pc.scrollTop - was) < .5 ? still + .3 : 0;   // the second: the end of the pages
      if(!told && (still >= 12 || late)) tell(true);
      requestAnimationFrame(step);
    })();
  });
}

/* ── choosing it ── */
window.TehfizMushaf = (function(){
  const KEY = 'tehfiz_mushaf', LINES = [['q15', '15'], ['t16', '16'], ['t13', '13']];
  const clean = v => MUSHAFS[v] ? v : 'madinah';
  const own = () => { let v = null; try{ v = localStorage.getItem(KEY); }catch{} return clean(v); };
  const api = {
    source: null,      // teacher: {get() → id or null, set(id) → true when kept for the open student, note()}
    reload: null,      // each app: draw the page again, at this ayah
    own, clean,
    get: () => { const v = api.source && api.source.get(); return v ? clean(v) : own(); },
    set(v){
      v = clean(v);
      if(v !== 'madinah') try{ localStorage.setItem(KEY + '_ip', v); }catch{}
      if(!(api.source && api.source.set(v))) try{ localStorage.setItem(KEY, v); }catch{}
      render();
      return api.sync();
    },
    /* Shows the mushaf that get() names, if another one is on the page. */
    async sync(){
      const want = api.get();
      if(want === _mzId){ render(); return; }
      const turn = api._turn = (api._turn || 0) + 1;
      try{ await mzReady(want); }
      catch(e){
        console.warn(e);
        if(turn === api._turn && typeof showToast === 'function') showToast('The IndoPak mushaf could not be loaded. Check the internet.');
        return;
      }
      if(typeof juzIdle === 'function') await juzIdle();   // a juz on its way is drawn in the numbers it was asked for
      if(turn !== api._turn || api.get() !== want) return;
      const at = _mzCapture();            // before the numbers change
      _mzId = want;
      const inp = document.getElementById('jumpPageInput'); if(inp){ inp.min = mzNo(1); inp.max = mzNo(mzPages()); }
      render();
      if(api.reload) await api.reload(at);
    },
    render,
  };
  _mzId = own();       // before the first page is drawn
  function lastIp(){ let v = null; try{ v = localStorage.getItem(KEY + '_ip'); }catch{} return v && v !== 'madinah' && MUSHAFS[v] ? v : 'q15'; }
  const what = id => id === 'madinah' ? '604 pages, 15 lines' : `${MUSHAFS[id].lines} lines, ${MUSHAFS[id].pages} pages, as in the ${MUSHAFS[id].print} print. Strength and reports count Madinah pages, so everyone compares alike.`;
  api.rows = cls => {
    const v = api.get(), ip = v !== 'madinah', b = (id, l, on, say) => `<button type="button" class="${cls}" data-tzmz="${id}" data-tzh="pages" aria-pressed="${on}" title="${what(id)}"${say ? ` aria-label="${say}"` : ''}>${l}</button>`;
    return { mushaf: b('madinah', 'Madinah', !ip) + b(ip ? v : lastIp(), 'IndoPak', ip), lines: ip ? LINES.map(([id, l]) => b(id, l, id === v, l + ' lines')).join('') : '',
      note: (api.source && api.source.note && api.source.note()) || '' };
  };
  function render(){
    const pc = document.getElementById('viewPagesChoice');
    if(!pc) return;
    let box = document.getElementById('mushafPick');
    if(!box){
      box = document.createElement('div'); box.id = 'mushafPick';
      const first = pc.parentNode.parentNode.querySelector('.view-controls');
      first.parentNode.insertBefore(box, first);
    }
    const r = api.rows('vc-btn tz-vseg');
    box.innerHTML = `<div class="view-controls"><span class="tzh-vp-l">MUSHAF</span><div class="tz-vseg-row" role="group" aria-label="Mushaf">${r.mushaf}</div>${window.TehfizHeader && TehfizHeader.gearHtml ? TehfizHeader.gearHtml() : ''}</div>` +
      (r.lines ? `<div class="view-controls"><span class="tzh-vp-l">LINES</span><div class="tz-vseg-row" role="group" aria-label="Lines on a page">${r.lines}</div></div>` : '') +
      (r.note ? `<p class="mz-note"></p>` : '');
    if(r.note) box.querySelector('.mz-note').textContent = r.note;
  }
  document.addEventListener('click', e=>{
    const b = e.target.closest && e.target.closest('[data-tzmz]');
    if(b) api.set(b.dataset.tzmz);
  });
  window.addEventListener('storage', e=>{ if(e.key === KEY) api.sync(); });
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
  return api;
})();

// ── SHARED MUSHAF HELPERS ──
// s27 (D6/F7): drawn in the theme's ornament colour. It was the old gold,
// hard-coded, so every printed page carried it whatever the theme.
function ornamentSVG(id){
  return`<svg style="color:var(--ornament,#626973)" viewBox="0 0 400 18" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="orn${id}" x="0" y="0" width="40" height="18" patternUnits="userSpaceOnUse"><line x1="0" y1="9" x2="40" y2="9" stroke="currentColor" stroke-width=".6" opacity=".4"/><circle cx="20" cy="9" r="3.5" fill="none" stroke="currentColor" stroke-width=".8" opacity=".6"/><circle cx="0" cy="9" r="1.5" fill="currentColor" opacity=".35"/><circle cx="40" cy="9" r="1.5" fill="currentColor" opacity=".35"/><path d="M14,9 Q17,5 20,9 Q23,13 26,9" fill="none" stroke="currentColor" stroke-width=".7" opacity=".5"/></pattern></defs><rect width="400" height="18" fill="url(#orn${id})"/></svg>`;
}

// Plain spacer block — fills the vertical gap on pages 1-2 (Madinah mushaf's
// ornate, shorter opening layout) so they match the height of a standard page.
// Left as blank space for now; can be restyled with decoration later.
// data-line-deficit stores the HALF-deficit this block represents (in line
// units, not px) so applyMushafZoomToDOM can recompute its height live when
// zoom changes, without needing a full page re-render.
function mushafBufferBlock(pg, heightPx, halfDeficitLines){
  if(heightPx < 6) return '';
  return `<div class="msl-buffer" data-half-deficit="${halfDeficitLines}" style="height:${heightPx}px;"></div>`;
}

// Standard Madinah mushaf layout: 15 text lines per page. Pages 1-2 (Al-Fatihah /
// opening of Al-Baqarah) render fewer due to their ornate, centered layout — the
// buffer panel below fills that visual gap so every page reads as the same height.
const STANDARD_LINES_PER_PAGE = 15;

/* Height of a mushaf line in em (TehfizLines, s43). CSS reads the same number
   as --msl-h; every height calculation asks mslLineEm(). */
function mslLineEm(){ return window.TehfizLines ? TehfizLines.em() : 2.1; }

function mushafPageHeader(pg,juzNum,vv){
  const pageJuz=mzJuzOfPage(pg);
  const sNums=[...new Set(vv.map(v=>+v.verse_key.split(':')[0]))];
  const s0=sNums[0],sL=sNums[sNums.length-1];
  const ar=s0===sL?(AR_NAMES[s0-1]||''):(AR_NAMES[s0-1]||'')+' · '+(AR_NAMES[sL-1]||'');
  const en=s0===sL?`${s0}. ${SURAH_NAMES[s0-1]||''}`:`${s0}. ${SURAH_NAMES[s0-1]||''} – ${sL}. ${SURAH_NAMES[sL-1]||''}`;
  // Arabic running head with the Latin under it; the page style decides the layout.
  return`<div class="mushaf-page-header"><span class="mph-juz"><span class="mph-ar">الجزء ${toAr(pageJuz)}</span><span class="mph-en">Juz ${pageJuz}</span></span><span class="mph-surah">${ar}<span class="mph-surah-en">${en}</span></span><span class="mph-right"></span></div>`;
}

/* Two readouts in the footer: how far to the end of this surah on the left,
   how far to the end of the juz on the right. On by default — it is the
   question a hafiz asks constantly and the page already knows the answer.
   The surah readout is suppressed for surahs of two pages or fewer: "1 page to
   the end of Al-Kawthar" is noise, not information. */
function _pagesLeftText(pg){
  if(appSettings.showPageProgress === false) return {left:'', right:''};
  let s = surahOfPage(pg), sEnd = SURAH_PAGES[(s-1)*2 + 1], sStart = SURAH_PAGES[(s-1)*2];
  if(_ipThere()){                      // s40: this print's own pages
    s = verseFromAbs(_ipAyahOf(_ipSets[_mzId].start[pg] - 1)).surah;   // the last surah on the page, as above
    sStart = mzPageOfVerse(s, 1); sEnd = mzPageOfVerse(s, AYAH_COUNTS[s-1], true);
  }
  const j = _ipThere() ? mzJuzOfPage(pg) : juzOfPage(pg), jEnd = _ipThere() ? mzJuzEnd(j) : JUZ_PAGE_END[j-1];
  const name = (typeof SURAH_NAMES !== 'undefined' && SURAH_NAMES[s-1]) || `Surah ${s}`;
  let left = '';
  if(sEnd - sStart + 1 > 2){
    const n = sEnd - pg;
    left = n <= 0 ? `Last page of ${name}` : `${n} page${n===1?'':'s'} to end of ${name}`;
  }
  const n2 = jEnd - pg;
  const right = n2 <= 0 ? `Last page of Juz ${j}` : `${n2} page${n2===1?'':'s'} to end of Juz ${j}`;
  return {left, right};
}

/* Page numbers follow the verse-number toggle: Arabic-Indic by default, Latin
   when "Latin verse & page numbers" is on — one choice for every numeral on
   the page. */
function _pageNumLatin(){ return typeof appSettings !== 'undefined' && !!appSettings.latinNumerals; }

function mushafPageFooter(pg){
  const p = _pagesLeftText(pg);
  if(_ipThere()) p.right = `${p.right}${p.right ? ' · ' : ''}<span class="mpf-mad">Madinah page ${mzMadinahPage(pg)}</span>`;
  return`<div class="mushaf-page-footer"><span class="mpf-prog mpf-prog-l">${p.left}</span><span class="mpf-prog mpf-prog-r">${p.right}</span><div class="mpf-ornament">${ornamentSVG(pg+'a')}</div><div class="mpf-divider"></div><div class="mpf-num${_pageNumLatin()?'':' ar'}">${_pageNumLatin()?mzNo(pg):toAr(mzNo(pg))}</div><span class="mpf-juz">Juz ${juzOfPage(pg)}</span><div class="mpf-divider"></div><div class="mpf-ornament">${ornamentSVG(pg+'b')}</div></div>`;
}

// Applies the current zoom level's metrics to all rendered pages, and (re)registers
// the resize handler so sizing stays correct as the viewport changes.
function attachMushafScaler(){
  applyMushafZoomToDOM(computeMushafZoomMetrics());
  if(window._mushafResizeHandler) window.removeEventListener('resize',window._mushafResizeHandler);
  window._mushafResizeHandler=reapplyMushafZoomOnResize;
  window.addEventListener('resize',window._mushafResizeHandler);
  // Refresh the live Surah:Ayah/Page readout immediately after a render —
  // otherwise it would show stale data until the user's next scroll.
  if(viewMode==='mushaf'){
    updateLivePosition_cheap();
    clearTimeout(_posNavAyahDebounceTimer);
    _posNavAyahDebounceTimer = setTimeout(updateLivePosition_ayah, 180);
  }
}

function renderTermChoice(){
  const el = document.getElementById('termChoice');
  if(!el) return;
  el.innerHTML = Object.keys(SESSION_TYPE_PRESETS).map(k=>{
    const names = SESSION_TYPE_PRESETS[k].filter(t=>t.id!=='unassigned').map(t=>t.label).join(' / ');
    const on = k===_sessionTypePreset;
    return `<button class="term-opt${on?' on':''}" onclick="setSessionTypePreset('${k}')">${names}</button>`;
  }).join('');
}

// ═══════════════════════════════════════════════════════════════════
// MAKHARIJ
// ───────────────────────────────────────────────────────────────────
// The articulation points under 5 regions (Ibn al-Jazari's count of 17, the
// majority position; a minority of classical scholars count 14 or 16 by not
// treating al-jawf separately).
//
// This table yields SIXTEEN distinct points, not seventeen, and that is
// correct: the seventeenth is al-khayshum, the nasal cavity, which is where
// ghunnah resonates rather than where any letter is articulated. No letter has
// it as its base makhraj, so it has no row here.
//
// Hardcoded rather than fetched: it is 29 rows,
// it never changes, and no dataset publishes it — the tajweed annotations
// describe recitation RULES, not where a letter is articulated.
//
// waw and ya appear at their CONSONANTAL points here. As madd letters they
// belong to al-jawf, but that depends on the vowel context, and for "which
// letter did he mispronounce" the consonantal point is what the teacher means.
const MAKHRAJ = {
  'ا':{p:'jawf',          r:'Jawf',    label:'Oral cavity'},
  'ء':{p:'halq-aqsa',     r:'Halq',    label:'Deepest throat'},
  'ه':{p:'halq-aqsa',     r:'Halq',    label:'Deepest throat'},
  'ع':{p:'halq-wasat',    r:'Halq',    label:'Middle throat'},
  'ح':{p:'halq-wasat',    r:'Halq',    label:'Middle throat'},
  'غ':{p:'halq-adna',     r:'Halq',    label:'Nearest throat'},
  'خ':{p:'halq-adna',     r:'Halq',    label:'Nearest throat'},
  'ق':{p:'lisan-aqsa',    r:'Lisan',   label:'Deepest tongue · soft palate'},
  'ك':{p:'lisan-aqsa-f',  r:'Lisan',   label:'Deepest tongue · hard palate'},
  'ج':{p:'lisan-wasat',   r:'Lisan',   label:'Middle of tongue'},
  'ش':{p:'lisan-wasat',   r:'Lisan',   label:'Middle of tongue'},
  'ي':{p:'lisan-wasat',   r:'Lisan',   label:'Middle of tongue'},
  'ض':{p:'lisan-hafah',   r:'Lisan',   label:'Edge of tongue · molars'},
  'ل':{p:'lisan-lam',     r:'Lisan',   label:'Edge of tongue · front gums'},
  'ن':{p:'lisan-noon',    r:'Lisan',   label:'Tip of tongue · gums'},
  'ر':{p:'lisan-ra',      r:'Lisan',   label:'Tip of tongue · gums, curled'},
  'ط':{p:'lisan-nita',    r:'Lisan',   label:'Tip of tongue · roots of upper teeth'},
  'د':{p:'lisan-nita',    r:'Lisan',   label:'Tip of tongue · roots of upper teeth'},
  'ت':{p:'lisan-nita',    r:'Lisan',   label:'Tip of tongue · roots of upper teeth'},
  'ص':{p:'lisan-safir',   r:'Lisan',   label:'Tip of tongue · behind front teeth'},
  'س':{p:'lisan-safir',   r:'Lisan',   label:'Tip of tongue · behind front teeth'},
  'ز':{p:'lisan-safir',   r:'Lisan',   label:'Tip of tongue · behind front teeth'},
  'ظ':{p:'lisan-lithawi', r:'Lisan',   label:'Tip of tongue · edges of upper teeth'},
  'ذ':{p:'lisan-lithawi', r:'Lisan',   label:'Tip of tongue · edges of upper teeth'},
  'ث':{p:'lisan-lithawi', r:'Lisan',   label:'Tip of tongue · edges of upper teeth'},
  'ف':{p:'shafah-fa',     r:'Shafah',  label:'Inner lower lip · upper teeth'},
  'ب':{p:'shafah-batn',   r:'Shafah',  label:'Both lips'},
  'م':{p:'shafah-batn',   r:'Shafah',  label:'Both lips'},
  'و':{p:'shafah-batn',   r:'Shafah',  label:'Both lips, rounded'},
};

// Hamza and its seats all resolve to ء; alif maqsura to ya; ta marbuta to ha;
// alif wasla to alif. These are seat/orthography variants, not distinct
// articulation points.
const MAKHRAJ_NORM = {'أ':'ء','إ':'ء','آ':'ء','ؤ':'ء','ئ':'ء','ى':'ي','ة':'ه','ٱ':'ا'};

function makhrajOf(letter){ return MAKHRAJ[MAKHRAJ_NORM[letter] || letter] || null; }

// ═══════════════════════════════════════════════════════════════════
// TAJWEED RULE ANNOTATIONS
// ───────────────────────────────────────────────────────────────────
// api.quran.com returns text_uthmani_tajweed: the verse with <tajweed class=…>
// spans wrapping the affected letters. The class name IS the rule, so the
// cross-word rules — idghaam, ikhfa and iqlab, which depend on the first letter
// of the FOLLOWING word — arrive already resolved. That is the part worth not
// writing ourselves.
//
// A full census of all 6,236 verses: 17 distinct classes, at most 5 on any one
// word, and 41.9% of words carry none at all.
const TAJWEED_RULES = {
  ham_wasl:            {label:'Hamzat al-wasl',   short:'Hamzat wasl'},
  laam_shamsiyah:      {label:'Lam shamsiyyah',   short:'Lam shams.'},
  slnt:                {label:'Silent letter',    short:'Silent'},
  // The upstream annotation calls this "normal madd", but it does NOT mark
  // natural madd in general. Sampled across four surahs, every single span it
  // produces is an UNWRITTEN madd letter — superscript alef (the dagger alif,
  // khara zabar), alef with wavy hamza, small waw, small yeh. Not one ordinary
  // alif, waw or yaa. Which makes sense as a colouring convention: the schemes
  // highlight what a reader might miss, and nobody misses the alif in قَالَ.
  // (It also merges two classical rules — the dagger-alif cases are madd
  // tabee'i written differently, while the small waw and yeh on the pronoun هـ
  // are madd silah sughra. Both run to two counts, so the merge is harmless
  // for our purposes, but the label should not claim more than it knows.)
  // The short form carries a tatweel before the mark. A combining character
  // with no base letter renders as a stray accent or a dotted circle depending
  // on the font; ـٰ gives it something to sit on.
  madda_normal:        {label:'Madd · unwritten', short:'Madd ـٰ'},
  // Derived by us, not by the annotation — see harfMaddPositions(). This is
  // madd asli / madd tabee'i proper: a madd letter carrying no vowel after its
  // matching harakah. It is the commonest madd in the Quran and the annotation
  // marks none of it, which left the commonest madd error impossible to record
  // against the word it happened on.
  madd_tabee:          {label:'Madd · natural',   short:'Madd 2'},
  madda_permissible:   {label:'Madd · permissible', short:'Madd 2-6'},
  madda_obligatory:    {label:'Madd · obligatory',  short:'Madd 4-5'},
  madda_necessary:     {label:'Madd · lazim',     short:'Madd 6'},
  ghunnah:             {label:'Ghunnah',          short:'Ghunnah'},
  ikhafa:              {label:'Ikhfa',            short:'Ikhfa'},
  ikhafa_shafawi:      {label:'Ikhfa shafawi',    short:'Ikhfa shaf.'},
  idgham_ghunnah:      {label:'Idghaam with ghunnah',    short:'Idgh. +gh'},
  idgham_wo_ghunnah:   {label:'Idghaam without ghunnah', short:'Idgh. −gh'},
  idgham_shafawi:      {label:'Idghaam shafawi',  short:'Idgh. shaf.'},
  idgham_mutajanisayn: {label:'Idghaam mutajanisayn', short:'Idgh. mutaj.'},
  idgham_mutaqaribayn: {label:'Idghaam mutaqaribayn', short:'Idgh. mutaq.'},
  iqlab:               {label:'Iqlab',            short:'Iqlab'},
  qalaqah:             {label:'Qalqalah',         short:'Qalqalah'},
};

// ── ONE RECORD, TWO PATHS ───────────────────────────────────────────
// Madd, Ghunnah and Qalqalah exist BOTH as mistake types in the row above and
// as rules in the row below, which meant the same observation could be stored
// two different ways depending on which the teacher tapped.
//
// Resolved by making the type the FAMILY and the rule the specific variant,
// and by keeping them in step automatically in both directions:
//   • picking a family type narrows the rule row to that family
//   • picking a rule retags the type to its family
// So "Madd → Madd 4-5" and "Tajweed → Madd 4-5" produce the identical record.
// The type ids are unchanged, so sessions already recorded still read correctly.
const RULE_FAMILY = {
  madda_normal:'madd', madda_obligatory:'madd', madda_permissible:'madd', madda_necessary:'madd',
  madd_tabee:'madd',
  ghunnah:'ghunnah',
  qalaqah:'qalqalah',
};

/* ── RUKU ─────────────────────────────────────────────────────────────
   api.quran.com's `ruku_number` is GLOBAL — al-Baqarah begins at ruku 2, not
   1 — and what a teacher says out loud is "the third ruku of al-Baqarah". So
   the first global ruku of each surah is needed to convert, and it cannot be
   derived from a loaded page: a page starting mid-surah never contains that
   surah's first verse. Fetched once from the same API and embedded.
   Checked: al-Baqarah 40 rukus, Al-Imran 20, 558 in total. */
const RUKU_FIRST = [
  1, 2, 42, 62, 86, 102, 122, 146, 156, 172, 183, 193, 205, 211, 218, 224, 240, 252, 264,
  270, 278, 285, 295, 301, 310, 316, 327, 334, 343, 350, 356, 360, 363, 372, 378, 383, 388, 393,
  398, 406, 415, 421, 426, 433, 436, 440, 444, 448, 452, 454, 457, 460, 462, 465, 468, 471, 474,
  478, 481, 484, 486, 488, 490, 492, 494, 496, 498, 500, 502, 504, 506, 508, 510, 512, 514, 516,
  518, 520, 522, 524, 525, 526, 527, 528, 529, 530, 531, 532, 533, 534, 535, 536, 537, 538, 539,
  540, 541, 542, 543, 544, 545, 546, 547, 548, 549, 550, 551, 552, 553, 554, 555, 556, 557, 558,
];

// Page span of every surah, [start, end] flattened — 114 pairs. From the
// chapters endpoint, which reports it directly.
const SURAH_PAGES = [
  1, 1, 2, 49, 50, 76, 77, 106, 106, 127, 128, 150, 151, 176, 177, 186, 187, 207, 208, 221, 221, 235,
  235, 248, 249, 255, 255, 261, 262, 267, 267, 281, 282, 293, 293, 304, 305, 312, 312, 321, 322, 331, 332, 341,
  342, 349, 350, 359, 359, 366, 367, 376, 377, 385, 385, 396, 396, 404, 404, 410, 411, 414, 415, 417, 418, 427,
  428, 434, 434, 440, 440, 445, 446, 452, 453, 458, 458, 467, 467, 476, 477, 482, 483, 489, 489, 495, 496, 498,
  499, 502, 502, 506, 507, 510, 511, 515, 515, 517, 518, 520, 520, 523, 523, 525, 526, 528, 528, 531, 531, 534,
  534, 537, 537, 541, 542, 545, 545, 548, 549, 551, 551, 552, 553, 554, 554, 555, 556, 557, 558, 559, 560, 561,
  562, 564, 564, 566, 566, 568, 568, 570, 570, 571, 572, 573, 574, 575, 575, 577, 577, 578, 578, 580, 580, 581,
  582, 583, 583, 584, 585, 586, 586, 586, 587, 587, 587, 589, 589, 590, 590, 590, 591, 591, 591, 592, 592, 593,
  593, 594, 594, 595, 595, 595, 595, 596, 596, 596, 596, 597, 597, 597, 597, 598, 598, 598, 598, 599, 599, 599,
  599, 600, 600, 600, 600, 600, 601, 601, 601, 601, 601, 601, 602, 602, 602, 602, 602, 602, 603, 603, 603, 603,
  603, 603, 604, 604, 604, 604, 604, 604,
];

// Page each juz starts and ends on, and the global ruku it starts at.
// Boundaries can share a page: juz 3 ends on 62 and juz 4 begins on 62.
const JUZ_PAGE_START = [1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582];

const JUZ_PAGE_END   = [21, 41, 62, 81, 101, 121, 141, 161, 181, 201, 221, 241, 261, 281, 301, 321, 341, 361, 381, 401, 421, 441, 461, 481, 502, 521, 541, 561, 581, 604];

const JUZ_FIRST_RUKU = [1, 18, 34, 51, 65, 82, 96, 115, 132, 150, 167, 183, 199, 218, 240, 261, 278, 295, 312, 330, 347, 366, 384, 401, 420, 440, 458, 478, 498, 520];

// Which surah a page belongs to: the last one that has begun by then. A page
// can hold the end of one surah and the start of another, and the one the
// reader is in when the page ends is the later one.
function surahOfPage(pg){
  for(let s = 114; s >= 1; s--) if(SURAH_PAGES[(s-1)*2] <= pg) return s;
  return 1;
}

function juzOfPage(pg){
  for(let j = 30; j >= 1; j--) if(JUZ_PAGE_START[j-1] <= pg) return j;
  return 1;
}

function _ord(n){
  const s = ['th','st','nd','rd'], v = n % 100;
  return n + (s[(v-20)%10] || s[v] || s[0]);
}

// verseKey -> global ruku number, filled from the page fetch.
const rukuByVerse = Object.create(null);

function surahRuku(surah, globalRuku){
  const base = RUKU_FIRST[surah - 1];
  return (base && globalRuku) ? (globalRuku - base + 1) : null;
}

/* A verse ENDS a ruku when the next verse belongs to a different one — which is
   where the ع sits in a printed mushaf. The last verse of a surah always ends
   one, and that case is decided without needing the next verse loaded. */
/* "1st of 40 in Al-Baqarah · 3rd of 12 in Juz 2".
   The juz figure is approximate at the edges by nature: a ruku can straddle a
   juz boundary, and this counts it in the juz it begins in. */
function rukuInfo(surah, globalRuku){
  const inSurah = surahRuku(surah, globalRuku);
  const surahTotal = (surah < 114 ? RUKU_FIRST[surah] : 559) - RUKU_FIRST[surah-1];
  let j = 30;
  while(j > 1 && JUZ_FIRST_RUKU[j-1] > globalRuku) j--;
  const inJuz    = globalRuku - JUZ_FIRST_RUKU[j-1] + 1;
  const juzTotal = (j < 30 ? JUZ_FIRST_RUKU[j] : 559) - JUZ_FIRST_RUKU[j-1];
  const name = (typeof SURAH_NAMES !== 'undefined' && SURAH_NAMES[surah-1]) || `Surah ${surah}`;
  return `${_ord(inSurah)} of ${surahTotal} ruku in ${name} · ${_ord(inJuz)} of ${juzTotal} in Juz ${j}`;
}

function rukuEndAt(surah, ayah){
  const g = rukuByVerse[`${surah}:${ayah}`];
  if(!g) return null;
  const nextKey = _nextVerseKey(`${surah}:${ayah}`);
  if(!nextKey) return surahRuku(surah, g);
  const [ns] = nextKey.split(':').map(Number);
  if(ns !== surah) return surahRuku(surah, g);      // surah end
  const gn = rukuByVerse[nextKey];
  if(!gn) return null;                              // next verse not loaded yet
  return gn !== g ? surahRuku(surah, g) : null;
}

/* ── Hizb and ruku discs in the page margin (s38) ──
   One place decides what they say, how big they are and where they sit, for
   both apps and for print. A disc is centred in the margin between the page's
   frame and its edge. The distance used to be a fixed 29px past the margin,
   which was right for the old thin border: the illuminated frame is wider, so
   the disc sat on it. `m` is the page's zoom metrics. */
function mushafMarkerBox(m){
  const style = document.documentElement.getAttribute('data-tz-page');
  const phone = document.body.classList.contains('compact-ui');
  const pad = (style === 'islimi' && !phone) ? 1.75 * m.font : m.innerPadding + (style === 'continuous' ? 0 : 1.5);
  const size = margin => Math.max(10, Math.round(phone ? margin - 4 : Math.min(margin - 8, MUSHAF_REF_HIZB_SIZE * m.scale)));
  const s = size(Math.min(m.marginLeft, m.marginRight));
  return { size:s, font:s / MUSHAF_REF_HIZB_SIZE * 10,
    left: +(pad + (m.marginLeft + s) / 2).toFixed(1), right: +(pad + (m.marginRight + s) / 2).toFixed(1) };
}
function _markerCss(box, side){
  return `${side}:-${box[side]}px;width:${box.size}px;height:${box.size}px;font-size:${box.font.toFixed(2)}px;`;
}
function hizbMarkerHtml(rub, m){
  const q = rub % 4;
  const cls = q === 1 ? 'hizb-full' : q === 3 ? 'hizb-half' : 'hizb-quarter';
  const inner = q === 1 ? `<span class="mh-w">حزب</span><b class="mh-n">${toAr(Math.ceil(rub/4))}</b>`
    : `<span class="mh-q">${q === 2 ? '¼' : q === 3 ? '½' : '¾'}</span>`;
  return `<span class="msl-hizb ${cls}" style="${_markerCss(mushafMarkerBox(m),'left')}">${inner}</span>`;
}
function rukuMarkerHtml(n, m, attrs){
  return `<span class="msl-hizb msl-ruku" style="${_markerCss(mushafMarkerBox(m),'right')}" ${attrs||''}><span class="mr-ain">ع</span><b class="mr-n">${n}</b></span>`;
}
/* After a zoom, a resize or a change of page style. */
function applyMushafMarkers(pages, m){
  const box = mushafMarkerBox(m);
  pages.forEach(p => p.querySelectorAll('.msl-hizb').forEach(el => {
    const side = el.classList.contains('msl-ruku') ? 'right' : 'left';
    el.style[side] = `-${box[side]}px`;
    el.style.width = el.style.height = box.size + 'px';
    el.style.fontSize = box.font.toFixed(2) + 'px';
  }));
}

function _nextVerseKey(key){
  const n = keyAbs(key);
  return Number.isFinite(n) && n < 6236 ? keyFromAbs(n + 1) : null;   // s38: nothing follows 114:6, so its ruku ends there
}

// ── ADDED vs MISSED ─────────────────────────────────────────────────
// Two different errors, and they need two different vocabularies.
//
// The whole reason the rule row is short is that the WORD narrows it: the
// annotation says which rules fall here, so the teacher picks from three or
// four rather than seventeen. That works only while the rule is genuinely
// present. When a student APPLIES a rule where none belongs — lengthens a
// letter that has no madd letter, nasalises a plain noon, bounces a letter
// that is not qalqalah — the annotation is useless by definition. The rule is
// not there; that is the error.
//
// So added mode builds from a fixed list instead. It is nine, not seventeen,
// because most of the distinctions between the seventeen only exist when the
// rule applies. The four madds are told apart by what FOLLOWS the madd letter
// — a hamzah gives muttasil or munfasil, a sukoon gives lazim, neither gives
// tabee'i. A student lengthening a letter with no madd letter at all has no
// hamzah-after and no sukoon-after, because there is nothing to be after.
// "Added madda_obligatory" would be a claim about a structure that is not in
// the text. Four options collapse to one. Idgham and ikhfa likewise: which
// variant applies is fixed by the letters present, so the letters decide it,
// not the teacher.
//
// Note the last three. ham_wasl, slnt and laam_shamsiyah are DEMOTED in missed
// mode as reading aids rather than errors — correct there, and backwards here.
// Pronouncing a silent letter, or a lam that should have assimilated, is
// exactly what a beginner does; and hamzat wasl is the commonest annotation in
// the Quran at 13,251 occurrences, which is 13,251 chances to read it wrongly.
// The ids are `add_*` and are deliberately NOT annotation rule ids.
//
// Reusing them was wrong twice over. `madda_normal` means madd tabee'i: a madd
// letter with no hamzah and no sukoon after it. A madd the student ADDED has no
// madd letter at all, so recording it under that id asserts a structure that is
// not in the text. And it would make the recurrence panel aggregate "shortened
// the natural madd" together with "lengthened something that was never a madd"
// — opposite errors under one heading, which is the `c0` mistake again.
//
// `fam` does two jobs: it retags the type so the record is identical however
// the teacher arrived, and it marks the three that auto-confirm when reached
// from their own family type. It does NOT hide them from the general list —
// all nine are offered under Tajweed, because that is the tab a teacher marking
// tajweed is already sitting in.
const ADDED_RULES = [
  {rule:'add_madd',      fam:'madd',     short:'Madd',        label:'Madd added',              hint:'lengthened where there is no madd letter'},
  {rule:'add_ghunnah',   fam:'ghunnah',  short:'Ghunnah',     label:'Ghunnah added',           hint:'nasalised where there is none'},
  {rule:'add_qalqalah',  fam:'qalqalah', short:'Qalqalah',    label:'Qalqalah added',          hint:'bounced a letter that is not qalqalah'},
  {rule:'add_ikhfa',     fam:null,       short:'Ikhfa',       label:'Ikhfa added',             hint:'hidden where it should be clear'},
  {rule:'add_idgham',    fam:null,       short:'Idghaam',     label:'Idghaam added',           hint:'merged where it should be clear'},
  {rule:'add_iqlab',     fam:null,       short:'Iqlab',       label:'Iqlab added',             hint:'changed where it should be clear'},
  // Silent letter, lam shamsiyyah and hamzat wasl are omitted for now. All
  // three are real added errors — pronouncing something that should not be
  // sounded is exactly what a beginner does — but nine chips made the row long
  // enough to scan rather than hit, which is the thing the row exists to avoid.
  // Add them back if they turn out to be marked often enough to be worth the
  // width; the ids are reserved and nothing else needs to change.
];

const ADDED_BY_FAMILY = {madd:'add_madd', ghunnah:'add_ghunnah', qalqalah:'add_qalqalah'};

// One place that knows about both vocabularies. Every display site goes through
// these rather than indexing TAJWEED_RULES directly — an `add_*` id is not in
// that table, so a direct lookup falls through to the raw id and the reader
// sees "add_madd".
function ruleLabel(id){
  const t = TAJWEED_RULES[id]; if(t) return t.label;
  const a = ADDED_RULES.find(r => r.rule === id); return a ? a.label : id;
}

// Which family a rule belongs to, across BOTH vocabularies.
//
// This is what lets `ghunnah` and `add_ghunnah` be grouped as one subject while
// staying two distinct errors: reporting groups on ruleFamily() and separates
// on subrule.err. It is also why ADDED_RULES still carries `fam` even though
// nothing retags the mistake type any more — the link lives in the data now
// rather than in the type id.
function ruleFamily(id){
  if(RULE_FAMILY[id]) return RULE_FAMILY[id];
  const a = ADDED_RULES.find(r => r.rule === id);
  return (a && a.fam) || null;
}


// For chips and pills. The added forms return their full label, because it is
// already short and because "Madd" alone would be indistinguishable from the
// natural madd sitting beside it in the same list.
/* s27 (D3): what a tajweed mark says in words, for both text reports. A rule
   on its own is the rule missed or mistimed, which is how the Tajweed tab
   groups it; printed bare ("Madd · natural") it read like a label, not a
   mistake, beside "Madd added". Returns {field, text} or null. */
/* s27 (I4): the short text report, one line per mistake, grouped Hifz then
   Tajweed. The full report runs to about 70 lines for 16 mistakes on
   WhatsApp; this says the same in about 20. Both apps' share screens offer
   it (Full / Short), remembered on the device. */
const SHARE_MODE_KEY = 'tehfiz_share_mode';
function shareMode(){ try { return localStorage.getItem(SHARE_MODE_KEY) === 'short' ? 'short' : 'full'; } catch { return 'full'; } }
function setShareModeStored(m){ try { localStorage.setItem(SHARE_MODE_KEY, m === 'short' ? 'short' : 'full'); } catch {} }
function shareModeBar(){
  const m = shareMode();
  const b = (k, l) => `<button type="button" class="share-mode-b${m===k?' on':''}" aria-pressed="${m===k}" onclick="setShareMode('${k}')">${l}</button>`;
  return `<div class="share-mode" role="group" aria-label="Report length">${b('full','Full')}${b('short','Short: one line each')}</div>`;
}
function shortTextReport(sessions, mistakes){
  const S = sessions || [], ml = mistakes || [];
  const dt = s => (typeof sessionDateText === 'function' ? sessionDateText(s) : (s.date || ''));
  const bySurah = (a,b)=>a.surah-b.surah||a.ayah-b.ayah||(a.wordPos||0)-(b.wordPos||0);
  // The teacher app keeps type settings on the lesson, the viewer on each mistake.
  const cfgOf = m => m.typeConfig || (S.length === 1 ? S[0].typeConfig : null) || null;
  const t0 = corrTally(ml);
  // Synced lessons carry no name, so only what is there is joined.
  const head = S.length === 1 ? [S[0].student, sessionNameOf(S[0]), dt(S[0])] : [S[0] && S[0].student, S.length + ' lessons'];
  let t = '📖 *Lesson report* — ' + head.filter(Boolean).join(' · ') + '\n';
  const lv = [['c0','Lvl 0'],['c1','Lvl 1'],['c2','Lvl 2'],['c3','Lvl 3'],['c4','Other']].filter(([k])=>t0[k]).map(([k,l])=>`${l}: ${t0[k]}`).join(' · ');
  if(!ml.length) t += 'No mistakes logged\n';
  else t += (t0.scored ? `${t0.scored} Hifz${lv ? ` (${lv})` : ''}` : '') + (t0.scored && t0.tajweed ? '  ·  ' : '') + (t0.tajweed ? `${t0.tajweed} Tajweed` : '') + '\n';
  S.forEach(s => { if(s.remarks) t += `📝 ${S.length > 1 ? dt(s) + ': ' : ''}${s.remarks}\n`; });
  if(S.length === 1 && S[0].spotTest && S[0].spotTest.enabled && (S[0].spotTest.spots||[]).length){
    const sp = spotTally(S[0].spotTest.spots);
    t += `🎲 Spot test: ${sp.pass} passed · ${sp.partial} partial · ${sp.fail} failed\n`;
  }
  const hz = ml.filter(m => !isTajweedMistake(m, cfgOf(m))).sort(bySurah);
  const tj = ml.filter(m =>  isTajweedMistake(m, cfgOf(m))).sort(bySurah);
  if(hz.length){
    t += '\n*Hifz*\n';
    hz.forEach(m => { const c = mCorrLabel(m, cfgOf(m)); t += `• ${m.surah}:${m.ayah} ${m.word || ''} — ${mTypeLabel(m, cfgOf(m))}${c ? ' · ' + String(c).split(' · ')[0] : ''}${m.note ? ' — ' + m.note : ''}\n`; });
  }
  if(tj.length){
    t += '\n*Tajweed*\n';
    tj.forEach(m => { const w = tajweedMarkText(m.subrule); t += `• ${m.surah}:${m.ayah} ${m.word || ''} — ${w ? w.text : mTypeLabel(m, cfgOf(m))}${m.note ? ' — ' + m.note : ''}\n`; });
  }
  return t;
}

function tajweedRuleName(sr){
  if(!sr) return null;
  if(sr.rule) return ruleLabel(sr.rule);
  if(sr.letter){ const mk = makhrajOf(sr.letter); return 'Letter ' + sr.letter + (mk ? ' · ' + mk.label : ''); }
  if(sr.family) return sr.label || sr.family;
  return null;
}
/* s27 (I1): the text reports' one-line breakdown: "Madd · natural 2, Iqlab 1". */
function tajweedBreakdown(mistakes){
  const by = {};
  (mistakes||[]).forEach(m=>{ const k = tajweedRuleName(m.subrule) || 'Rule not named'; by[k] = (by[k]||0) + 1; });
  return Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([k,n])=>k + ' ' + n).join(', ');
}
function tajweedMarkText(sr){
  if(!sr) return null;
  if(sr.letter){ const mk = makhrajOf(sr.letter); return {field:'Letter', text: sr.letter + (mk ? '  — ' + mk.label : '')}; }
  if(sr.rule) return {field:'Rule', text: sr.err === 'added' ? ruleLabel(sr.rule) : ruleLabel(sr.rule) + ' — not applied'};
  if(sr.family) return {field:'Rule', text: (sr.label || sr.family) + ' — not applied'};
  return null;
}

function ruleShort(id){
  const t = TAJWEED_RULES[id]; if(t) return t.short;
  const a = ADDED_RULES.find(r => r.rule === id); return a ? a.label : id;
}

// ═══════════════════════════════════════════════════════════════════
// MISTAKES LIST
// ═══════════════════════════════════════════════════════════════════
// Thin alias kept because it reads better at the ~10 call sites that only
// want the class name. The mapping itself lives in SEVERITY.
function _sevClassForCorr(corr){ return sev(corr).cls; }

// ── HIGHLIGHTING THE MARKED LETTER ──────────────────────────────────
// Finds the idx-th base letter in a display string and returns its character
// span, absorbing the diacritics that follow it so the mark travels with its
// letter rather than being orphaned.
//
// The counting rule MUST match wordLetters(): skip combining marks, skip
// tatweel, count everything else that normalises into the makhraj table — so
// the two agree without the viewer needing a copy of that table.
//
// U+0671 ALIF WASLA is included explicitly and is easy to miss: it sits
// OUTSIDE the U+0621-U+064A block, it opens a very large share of Quranic
// words (ٱلْـ), and wordLetters() folds it to alif. Leaving it out shifted every
// letter index by one on any word beginning with it.
const _AR_BASE = /[\u0621-\u063F\u0641-\u064A\u0671]/;

function letterSpanAt(text, idx){
  const ch = [...(text || '')];
  let n = -1;
  for(let k = 0; k < ch.length; k++){
    if(/\p{Mn}/u.test(ch[k])) continue;
    if(!_AR_BASE.test(ch[k])) continue;
    if(++n === idx){
      let end = k;
      while(end + 1 < ch.length && /\p{Mn}/u.test(ch[end + 1])) end++;
      return [k, end];
    }
  }
  return null;
}

// The word with its marked letter wrapped. Returns escaped HTML either way.
//
// The wrapper carries ONLY colour, background and text-decoration. Anything
// that creates a layout box — padding, margin, border, inline-block — breaks
// Arabic cursive joining across the span boundary and the word visibly falls
// apart. This is why the highlight is an underline and a tint rather than a
// bordered pill.
function wordWithLetter(m){
  const text = m.word || '';
  const sr = m.subrule;
  if(!sr || typeof sr.letterIndex !== 'number') return esc(text);
  const span = letterSpanAt(text, sr.letterIndex);
  if(!span) return esc(text);
  const ch = [...text];
  return esc(ch.slice(0, span[0]).join(''))
       + '<span class="lt-hit">' + esc(ch.slice(span[0], span[1] + 1).join('')) + '</span>'
       + esc(ch.slice(span[1] + 1).join(''));
}

// Severity for a MISTAKE, which is not the same question as severity for a
// correction id. Tajweed types have no intervention level at all, so they get
// their own treatment rather than falling through to sev-0.
//
// Gated on the type's category and NOT merely on a null correction: legacy
// mistakes exist with no correction recorded, and those are ordinary hifz
// mistakes that must keep reading as level 0.
function isTajweedMistake(m, cfg){
  const t = resolveType(cfg || m.typeConfig || null, m.type);
  return !!(t && t.category === 'tajweed');
}

function sevForMistake(m, cfg){
  if(!isTajweedMistake(m, cfg)) return sev(m.correction);
  // s11: an ADDED rule carries a second class, so every place that draws a
  // tajweed mark (card, mushaf word, review) can tell it from one left out.
  return isAddedTajweed(m) ? SEVERITY_TAJWEED_ADDED : SEVERITY.tajweed;
}
const SEVERITY_TAJWEED_ADDED = {...SEVERITY.tajweed, cls:'sev-tajweed tj-added'};

// What the level slot should say. For tajweed that is the rule and, when the
// teacher named one, the letter — which is the information intervention would
// have occupied that space with.
function mLevelText(m, cfg){
  if(!isTajweedMistake(m, cfg)) return mCorrLabel(m, cfg);
  const sr = m.subrule;
  if(sr && sr.letter) return `Tajweed · ${sr.letter}`;
  if(sr && sr.rule)   return sr.label || ruleLabel(sr.rule) || 'Tajweed';
  // Family-level: the teacher tapped Madd/Ghunnah/Qalqalah and committed
  // without naming a rule. The family IS what they said, so it has to show;
  // falling through to a bare 'Tajweed' threw it away.
  if(sr && sr.family) return sr.label || (getType(sr.family)||{}).label || 'Tajweed';
  return 'Tajweed';
}

function rvSetListOpen(v){ _rvListOpen = !!v; }

/* The chart is navigation, not decoration: a bar narrows the list below to that
   page. stopPropagation is not needed — the bars sit inside .seg-stat, whose
   own onclick would otherwise also toggle the segment filter, so the handler
   below is bound on the button and the card's handler is suppressed in CSS via
   pointer-events on .plc. */
function _rvApplyPageFilter(segs, ml){
  if(!_rvPageFilter) return ml;
  const out = ml.filter(m=>pageForVerse(m.surah, m.ayah) === _rvPageFilter);
  /* A page with no mistakes is a legitimate thing to tap — the bar is a visible
     floor, not an absence. Returning an empty list would read as a bug, so the
     filter declines rather than emptying the section. */
  return out.length ? out : ml;
}

/* Two lists, each rendered only when it has entries.
   A teacher who never marks tajweed sees exactly what they saw before — one
   list, one heading — which is most sessions. The split appears only when both
   are present, and when only tajweed is present it appears alone rather than
   hiding under a heading that says "Mistakes by verse" and lists none of the
   memorisation ones a reader would expect. */
function _rvVersesSplit(ml, cfg){
  const hifz = (ml||[]).filter(m=>!isTajweedMistake(m,cfg));
  const taj  = (ml||[]).filter(m=>isTajweedMistake(m,cfg));
  if(!hifz.length && !taj.length) return _rvVerses(ml, cfg);   // empty state
  let h = '';
  if(hifz.length) h += _rvVerses(hifz, cfg, taj.length ? 'Hifz — by verse' : null);
  if(taj.length)  h += _rvVerses(taj,  cfg, 'Tajweed — by verse', true);
  return h;
}

// ── Strength: the headline number, with per-segment detail underneath ──
/* Absence is not perfection — the rule we wrote for tajweed and never applied
   back to memorisation.
   A tajweed-only session has no memorisation mistakes because none were being
   listened for, and strength-v3 divides by what was recited, so it returns a
   high score for a session that assessed nothing. That is the same invented
   result as reporting a clean tajweed section for a teacher who was not
   marking tajweed.
   Keyed on the session's FOCUS, declared or inferred, never on "there happen to
   be no hifz mistakes" — a genuinely flawless recitation must still score. */
function _rvStrength(s, ml){
  const segs = s.segments || [];
  const hifzAssessed = sessionFocus(s) !== 'tajweed';
  const score = gradedValue(s, hifzAssessed ? sessionStrength(segs, ml) : null);
  const graded = isTeacherGraded(s);
  const scorable = segs.filter(segmentScorable);
  const verses = scorable.reduce((n,sg)=>n+segVerseCount(segOrdered(sg)),0);
  /* Without this the dial falls to strengthBand(null) — "Not enough recited" —
     which is the wrong reason. Plenty was recited; memorisation simply was not
     what was being listened for, and a reader told the wrong reason will go
     looking for a fault in the recording. */
  const sub = !hifzAssessed
    ? 'Tajweed session — memorisation was not assessed'
    : scorable.length
      ? `${verses} verses recited across ${scorable.length} segment${scorable.length>1?'s':''}`
      : 'No fully-recited range recorded for this session';

  const segCards = segs.map(sg=>{
    const o = segOrdered(sg);
    const name = sg.rangeLabel || describeRange(o.startKey,o.endKey) || '—';
    const stage = sessionTypeLabel(sg.type);
    if(sg.mode==='spot'){
      const t = spotTally(sg.spots||s.spotTest?.spots||[]);
      const done = t.pass+t.partial+t.fail;
      return `<div class="seg-stat spot${_rvSegFilter===sg.id?' sel':''}" onclick="rvFilterSegment('${sg.id}')"
                   title="Show only this segment's mistakes below">
        <div class="seg-stat-head"><span class="seg-stat-name">${esc(name)}</span><span class="seg-stat-stage">${esc(stage)} · Spot</span></div>
        <div class="seg-stat-body">${done?`<strong>${t.pass}/${done}</strong> passed`:'Not assessed'}${t.none?` · ${t.none} unassessed`:''}</div>
      </div>`;
    }
    const v = gradedValue(sg, segmentStrength(segs, sg, ml));
    const b = gradedBand(sg, v);
    const clean = cleanVerseStats(segs, sg, ml);
    const run   = longestCleanRun(segs, sg, ml);
    /* The chart lives inside this card, whose onclick toggles the segment
       filter. Without stopPropagation on the bars, tapping a page would also
       toggle the segment — and rvFilterSegment() clears _rvPageFilter, so the
       pick would undo itself in the same gesture. */
    return `<div class="seg-stat${_rvSegFilter===sg.id?' sel':''}" onclick="rvFilterSegment('${sg.id}')"
                 title="Show only this segment's mistakes below">
      <div class="seg-stat-head"><span class="seg-stat-name">${esc(name)}</span><span class="seg-stat-stage">${esc(stage)}</span></div>
      <div class="seg-stat-body">
        <span class="seg-stat-score" style="color:${bandInk(b)};">${v==null||bandOnly(sg)?'—':v+'%'}</span>
        <span class="seg-stat-band" style="color:${bandInk(b)};">${b.label}</span>
        ${isTeacherGraded(sg)?'<span class="seg-stat-clean" title="The teacher\u2019s own grade">teacher\u2019s grade</span>':''}
        ${clean?`<span class="seg-stat-clean">${clean.clean}/${clean.total} clean (${clean.pct}%)</span>`:''}
      </div>
      ${run?`<div class="seg-stat-run" title="Longest unbroken run of mistake-free verses.">
        longest clean run <strong>${run}</strong> of ${clean?clean.total:'?'}
      </div>`:''}
      ${pageLoadChartHTML(segs, sg, ml)}
    </div>`;
  }).join('');

  return strengthCardHTML(score, 'Memorisation strength' + (graded ? ' \u00b7 teacher\u2019s grade' : ''), sub, gradedBand(s, score), bandOnly(s))
       + (segCards?`<div class="seg-stats">${segCards}</div>`:'');
}

// ── Charts: type frequency bars + intervention donut ──────────────
// ═══════════════════════════════════════════════════════════════════
// s29: THE LESSON REPORT, ONE COPY (stage 7b, 16 Nov)
// ───────────────────────────────────────────────────────────────────
// The parts each app still kept its own copy of, which had drifted apart.
// The better version of each was kept: the viewer's header (it shows the
// declared focus and stands the level badges down when there is no Hifz),
// its page loads, clean run and strength inputs (they pass the lesson's
// type settings); the teacher app's spot test block (it escapes the reach
// and draws a plain row for a clean spot), donut and STRENGTH_TIP (per page,
// as the model now is); focusAyahs with the teacher app's rule that a tajweed
// mark has no level, and the progress report's order and limit.
// What differed by app is three hooks, each with a default that fits both.
// ═══════════════════════════════════════════════════════════════════
var TehfizLessonReport = {
  hooks: {},
  use(h){ Object.assign(this.hooks, h || {}); },
  // Where a lesson's report is drawn: the viewer's single-lesson panel first, else the review.
  root(){ return (this.hooks.root && this.hooks.root()) || document.getElementById('singleReviewContent') || document.getElementById('reviewContent'); },
  // The types to chart when a lesson carries none of its own.
  types(){ return (this.hooks.types && this.hooks.types()) || MISTAKE_TYPE_LIBRARY; },
  // The ? on the strength card.
  strengthHelp(){
    if(this.hooks.strengthHelp) return this.hooks.strengthHelp();
    if(typeof window.openInterventionGuide === 'function') return window.openInterventionGuide();
    if(typeof window.openShortcutsToStrength === 'function') return window.openShortcutsToStrength();
  },
};

const STRENGTH_TIP = 'Memorisation strength, shown as a percentage.\n\n'
  + 'It is a SCORE, not a proportion of the Quran retained.\n\n'
  + 'Scores are only comparable within the same model. Recited segments score '
  + 'under strength-v2; spot checks score under spot-v1, which uses the same '
  + 'curve but a different test condition — a cold start from a random point is '
  + 'harder than continuing, so the same student scores lower on spots.\n\n'
  + 'Combines how often the student slipped with how much help each slip needed, '
  + 'measured per PAGE recited, counting part-pages as fractions.\n\n'
  + 'Pages rather than verses because a verse is not a unit of quantity — they run '
  + 'from two words to over a hundred, so the same slips over a page of juz 30 and '
  + 'a page of Al-Baqarah used to score very differently. A page is a near-constant '
  + 'amount of text wherever you are.\n\n'
  + 'Weighting: Lvl 0 self-corrected 0.25 · Lvl 1 repeat 1 · Lvl 2 hint 2 · Lvl 3 taught 3.\n'
  + 'Level 0 counts a little rather than nothing, so a run of self-corrections '
  + 'never scores the same as a flawless recitation.\n\n'
  + 'Spot-tested and estimated ranges are excluded — they have no reliable verse count.';

function strengthInputs(mistakes, verseCount, pageCount){
  const all = mistakes||[];
  // Held out of the hifz score, counted separately so the inputs still
  // describe the whole session. See STRENGTH_MODEL_DEFAULT.
  const ml = all.filter(m => !isTajweedMistake(m, m && m.typeConfig || null));
  const tajweed = all.length - ml.length;
  const byLevel = {c0:0,c1:0,c2:0,c3:0,c4:0};
  ml.forEach(m=>{ const c = m?.correction && byLevel.hasOwnProperty(m.correction) ? m.correction : 'c0'; byLevel[c]++; });
  return {
    verses: verseCount||0,
    // Kept alongside verses rather than replacing it: verses cost nothing to
    // store and a future model may want either, or both.
    pages: +(pageCount||0).toFixed(4),
    mistakes: ml.length,
    tajweed,
    byLevel,
    weighted: +ml.reduce((n,m)=>n+mistakeWeight(m),0).toFixed(4),
  };
}

function segPageLoads(segs, seg, mistakes){
  const s = segOrdered(seg || {});
  if(!keyValid(s.startKey) || !keyValid(s.endKey)) return null;
  const a = keyAbs(s.startKey), b = keyAbs(s.endKey);
  if(!a || !b) return null;
  const lo = Math.min(a,b), hi = Math.max(a,b);
  const p1 = pageForAbs(lo), p2 = pageForAbs(hi);
  if(!p1 || !p2 || p2 < p1) return null;

  const pages = [];
  for(let p = p1; p <= p2; p++){
    const bd = pageBoundsAbs(p);
    const covered = bd
      ? Math.max(0, Math.min(hi, bd.last) - Math.max(lo, bd.first) + 1) /
        (bd.last - bd.first + 1)
      : 1;
    pages.push({page:p, load:0, count:0, tajweed:0, worst:null, covered:+covered.toFixed(3)});
  }
  const byPage = new Map(pages.map(p=>[p.page, p]));

  // Severity rank, so `worst` means what a teacher means by it: needing to be
  // taught outranks any number of self-corrections.
  const RANK = {c0:0, c4:1, c1:2, c2:3, c3:4};
  mistakesInSegment(segs, seg, mistakes).forEach(m=>{
    const rec = byPage.get(pageForVerse(m.surah, m.ayah));
    if(!rec) return;                       // outside the span; nothing to draw
    /* Counted apart, never together. `load` is a sum of intervention weights
       and a tajweed mark has no level to contribute; `worst` means most help
       needed, and none was recorded. Ported from the teacher app so the same
       page draws the same bar in both. */
    if(isTajweedMistake(m, m && m.typeConfig || null)){ rec.tajweed++; return; }
    rec.count++;
    rec.load += mistakeWeight(m);
    const c = (m && m.correction) || 'c0';
    if(rec.worst === null || (RANK[c]||0) > (RANK[rec.worst]||0)) rec.worst = c;
  });
  pages.forEach(p=>{ p.load = +p.load.toFixed(3); });
  return pages;
}

function focusAyahs(mistakes, limit){
  const by={};
  (mistakes||[]).forEach(m=>{
    if(!m.surah||!m.ayah) return;
    const k=`${m.surah}:${m.ayah}`;
    const e = by[k] || (by[k]={key:k, surah:m.surah, ayah:m.ayah, n:0, hits:0, weight:0, worst:'c0', words:new Set(), positions:new Set()});
    // Distinct word positions, not mistake records: a single three-word
    // mistake shouldn't outrank three separate slips on the same ayah.
    const lo=m.wordPos||0, hi=m.wordPosEnd||lo;
    for(let w=lo; w<=hi; w++) e.positions.add(w);
    e.n = e.positions.size;
    e.hits++;
    e.weight += mistakeWeight(m);
    e.words.add(m.word||'');
    // "Worst" means most help needed. A tajweed mistake needed none recorded,
    // so it must not set the value — it would claim c0, the mildest reading.
    if(!isTajweedMistake(m)){
      const order=METRICS_MODEL.focus.severityOrder;   // the same order as the progress report
      if((order[m.correction]??0) > (order[e.worst]??0)) e.worst = m.correction||'c0';
    }
  });
  return Object.values(by)
    .map(e=>({...e, words:[...e.words].filter(Boolean), score:e.weight * Math.sqrt(Math.max(1,e.hits))}))
    .sort((a,b)=>b.score-a.score || b.hits-a.hits)
    .slice(0, limit||METRICS_MODEL.focus.singleListLimit);
}

function longestCleanRun(segs, seg, mistakes){
  const o=segOrdered(seg);
  const n=segVerseCount(o);
  if(!n) return null;
  const hit=new Set(mistakesInSegment(segs, seg, mistakes)
    .filter(m=>!isTajweedMistake(m, m && m.typeConfig || null))
    .map(m=>absVerse(m.surah,m.ayah)));
  const from=keyAbs(o.startKey);
  let best=0, run=0;
  for(let v=from; v<from+n; v++){
    if(hit.has(v)){ run=0; } else { run++; if(run>best) best=run; }
  }
  return best;
}

function strengthCardHTML(v, label, sub, band, noPct){
  const b = band || strengthBand(v);
  return `<div class="str-card str-${b.key}" title="${STRENGTH_TIP}">
    <div class="str-dial">
      ${strengthArcSVG(v, b.color)}
      <div class="str-val" style="color:${bandInk(b)};">${v==null||noPct?'—':v+'%'}</div>
    </div>
    <div class="str-meta">
      <div class="str-title">${label}<span class="str-info" onclick="TehfizLessonReport.strengthHelp()">?</span></div>
      <div class="str-band" style="color:${bandInk(b)};">${b.label}</div>
      ${sub?`<div class="str-sub">${sub}</div>`:''}
    </div>
  </div>`;
}

function donutSVG(slices,total){
  if(!total) return`<svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="34" fill="none" stroke="var(--parchment3)" stroke-width="15"/></svg>`;
  const r=34,sw=15,circ=2*Math.PI*r;let off=0;
  return`<svg viewBox="0 0 96 96">${slices.map(s=>{const dash=(s.val/total)*circ;const p=`<circle cx="48" cy="48" r="${r}" fill="none" stroke="${s.color}" stroke-width="${sw}" stroke-dasharray="${dash} ${circ-dash}" stroke-dashoffset="${-off}" transform="rotate(-90 48 48)" opacity="${s.val?1:0}"/>`;off+=dash;return p;}).join('')}</svg>`;
}

function _rvHeader(s, t){
  return `<div class="rv-head">
    <h2>${esc(s.student)}</h2>
    <p class="rv-sub">${esc(sessionNameOf(s))} · ${sessionDateText(s)}${sessionTimeText(s)?` ${sessionTimeText(s)}`:''}${(s.duration&&s.duration!=='00:00')?` · ${esc(durationText(s.duration))}`:''}${
      /* Shown only when the teacher DECLARED it. The inferred value adds
         nothing a reader cannot see from the mistakes below, and printing a
         guess as a statement is how "no tajweed marked" becomes "tajweed was
         fine". */
      s.focus ? `<span class="rv-focus-tag" title="Set for this lesson">${esc(FOCUS_LABEL[s.focus])}</span>` : ''
    }</p>
    ${s.remarks?`<p class="rv-remarks">${esc(s.remarks)}</p>`:''}
    <div class="rv-badges">
      ${/* v1_201 (F6): with both kinds, name both. "6 mistakes · 3 tajweed" read
            as 6 in all, when the levels below add up to 6 Hifz alone. */
        (t.scored || !t.tajweed)?`<span class="m-badge" style="background:var(--parchment3);color:var(--ink2);">${t.tajweed ? `${t.scored} Hifz` : `${t.scored} mistake${t.scored!==1?'s':''}`}</span>`:''}
      ${t.tajweed?`<span class="m-badge" style="background:var(--tajweed-bg);color:var(--tajweed);">${t.tajweed} Tajweed</span>`:''}
      ${/* The level badges describe hifz mistakes only, so they stand down
            entirely when there are none. A tajweed-only session reading
            "9 mistakes · Lvl 1 0 · Lvl 2 0 · Lvl 3 0" was a contradiction
            printed for a student to puzzle over. */
        t.scored ? `
      ${t.c0?`<span class="m-badge" style="background:var(--green-bg);color:var(--green);">Lvl 0 · ${t.c0}</span>`:''}
      <span class="m-badge" style="background:var(--lvl1-yellow-bg);color:var(--lvl1-ink);">Lvl 1 · ${t.c1}</span>
      <span class="m-badge" style="background:var(--lvl2-orange-bg);color:var(--lvl2-orange);">Lvl 2 · ${t.c2}</span>
      <span class="m-badge" style="background:var(--red-bg);color:var(--red);">Lvl 3 · ${t.c3}</span>
      <span class="m-badge" style="background:var(--parchment3);color:var(--ink2);">◌ ${t.c4} other</span>` : ''}
    </div>
  </div>`;
}

function _rvSpotTest(spotTest, ml, cfg){
  if(!spotTest?.enabled || !spotTest.spots?.length) return '';
  const spots = spotTest.spots;
  const {pass,partial,fail,none} = spotTally(spots);
  return `<div class="spot-card">
    <div class="spot-card-title">🎲 Spot Test — ${spotTest.scopeInput||''} · ${spots.length} spots</div>
    <div class="spot-badges">
      <span class="m-badge" style="background:var(--green-bg);color:var(--green);">✓ ${pass} passed</span>
      <span class="m-badge" style="background:var(--amber-bg);color:var(--amber);">~ ${partial} partial</span>
      <span class="m-badge" style="background:var(--red-bg);color:var(--red);">✗ ${fail} failed</span>
      ${none?`<span class="m-badge" style="background:var(--parchment3);color:var(--ink3);">○ ${none} not assessed</span>`:''}
    </div>
    <div class="spot-rows">${spots.map((sp,i)=>{
      const sm = ml.filter(m=>m.spotId===sp.id);
      const mc = sm.length;
      const color = {pass:'var(--green)',partial:'var(--amber)',fail:'var(--red)'}[sp.outcome]||'var(--ink3)';
      const label = {pass:'✓ Pass',partial:'~ Partial',fail:'✗ Fail'}[sp.outcome]||'○ —';
      // Reach and score come from what was STORED on the spot, never recomputed
      // here: review runs with a different session's mistakes in scope.
      const reach = sp.reached && sp.reached.key ? sp.reached.key : null;
      const st = sp.strength || null;
      // Mistakes first and always shown — "Mistakes: 0" is a result, and hiding
      // it made a clean spot look like one nobody had assessed. Outcome last,
      // because it is the conclusion the two figures before it lead to.
      const head = `<span class="spot-row-n">#${i+1}</span>
        <span class="spot-row-ref">${sp.surahName} <span>${sp.surah}:${sp.ayah}${reach?` → ${esc(reach)}`:''}</span></span>
        <span class="spot-row-count">Mistakes: ${mc}</span>
        ${st?`<span class="spot-row-score" style="color:${bandInk(strengthBand(st.score))};" title="Only comparable with other spot checks — a cold start is harder than carrying on">${st.score}%</span>`:''}
        <span class="spot-row-outcome" style="color:${color};">${label}</span>`;
      // No mistakes: a plain row. A <details> with an empty body is a
      // disclosure arrow that does nothing when tapped.
      if(!mc) return `<div class="spot-row">${head}</div>`;
      return `<details class="spot-row-det"><summary class="spot-row">${head}
        <span class="spot-row-chev">▾</span></summary>
        <div class="spot-row-body">${sm
          .sort((a,b)=>a.surah-b.surah||a.ayah-b.ayah||a.wordPos-b.wordPos)
          .map(m=>_rvMistakeRow(m,cfg)).join('')}</div></details>`;
    }).join('')}</div>
  </div>`;
}

function rvFilterPage(pg){
  _rvPageFilter = (_rvPageFilter===pg) ? null : pg;
  /* singleReviewContent, for the same reason rvFilterSegment() uses it: the
     viewer has two review surfaces and the teacher app has one. Copying that
     function's body without this line would repaint the closed multi-session
     modal, and the tap would appear to do nothing. */
  const el = TehfizLessonReport.root();   // s29: the viewer's single-lesson panel, or the teacher app's review
  if(reviewingSession && el) el.innerHTML = buildReviewHTML(reviewingSession);
}

function rvFilterSegment(segId){
  _rvSegFilter = (_rvSegFilter===segId) ? null : segId;   // tapping again clears
  _rvPageFilter = null;                                   // a new segment discards a page pick
  /* singleReviewContent, NOT reviewContent. The viewer has two review surfaces
     — one session, and the multi-session view — where the teacher app has only
     one. This line was carried across unchanged, so it repainted the closed
     multi-session modal instead: the filter did apply, and nothing on screen
     moved. openSingleReview() is the only thing that renders buildReviewHTML
     here, so this must follow it. */
  const el = TehfizLessonReport.root();   // s29: the viewer's single-lesson panel, or the teacher app's review
  if(reviewingSession && el) el.innerHTML = buildReviewHTML(reviewingSession);
}

function buildReviewHTML(s){
  const cfg   = s.typeConfig || null;
  const segs  = s.segments || [];
  const all   = s.mistakes;
  // One filter, applied once, feeding every section below. The segment cards
  // are the control, so they always show their own full figures — everything
  // else (badges, charts, focus, list) narrows to the selected segment.
  const fseg  = _rvSegFilter ? segs.find(x=>x.id===_rvSegFilter) : null;
  const ml    = fseg ? mistakesInSegment(segs, fseg, all) : all;
  const tally = corrTally(ml);
  // Build the type list from the ids actually present in the mistakes, then
  // order it by the session's catalog. Deriving it from the catalog alone meant
  // that if a mistake's id wasn't in that list — an older save, a renamed or
  // deleted custom type — it matched nothing and EVERY bar read zero, with no
  // hint that 25 mistakes had gone uncounted.
  const present = [...new Set(ml.map(m=>migrateId(m.type)).filter(Boolean))];
  // s29: the app's active list of types when the lesson carries none (the
  // teacher app's own settings; the viewer has the library). Hook: types.
  const catalog = (cfg?.mistakeTypes || TehfizLessonReport.types()).map(t=>migrateId(t.id));
  const ordered = catalog.filter(id=>present.includes(id));      // catalog order first
  const extras  = present.filter(id=>!catalog.includes(id));     // then anything unlisted
  const types = [...ordered, ...extras];

  return _rvHeader(s, tally)
       + _rvStrength(s, all)
       + _rvFilterBar(fseg, ml.length, all.length)
       + _rvCharts(ml, cfg, types, tally)
       + _rvFocus(ml, cfg)
       + _rvSpotTest(s.spotTest, ml, cfg)
       /* Narrowed HERE and nowhere else. Passing a page-filtered list into
          _rvStrength would rebuild every chart from one page's mistakes — the
          bars would all collapse to the bar just tapped, and the strength score
          beside them would silently change. */
       + _rvVersesSplit(_rvApplyPageFilter(segs, ml), cfg);
}

function _rvCharts(ml, cfg, types, t){
  // migrateId on both sides: a session can hold mistakes saved under an older
  // id than its own typeConfig lists, which made every bar read zero.
  const tc   = Object.fromEntries(types.map(id=>[id, ml.filter(m=>migrateId(m.type)===migrateId(id)).length]));
  if(!types.length){
    return `<div class="charts-row"><div class="chart-box"><h4>Mistake types</h4>
      <div class="chart-note">No mistakes recorded</div></div>
      ${_rvDonut(t)}</div>`;
  }
  // Split by category rather than one mixed ranking. A hifz count and a tajweed
  // count are not the same measurement — tajweed errors scale with how many
  // opportunities the passage offered, hifz errors with how much was recalled —
  // so ranking them against each other in one list invites a comparison that
  // isn't there (DECISIONS_metric_split.md, "same question, different subject").
  const catOf = id => resolveType(cfg,id).category || 'other';
  const tajIds  = types.filter(id=>catOf(id)==='tajweed');
  const hifzIds = types.filter(id=>catOf(id)!=='tajweed');
  // Headings appear only when both are present. With one category the chart is
  // byte-for-byte what it was before, which is most sessions.
  const split = tajIds.length>0 && hifzIds.length>0;
  /* s27 (I1): Tajweed by RULE, not by type. "Tajweed 5" hid that 3 of the 5
     were madd; the type is only the family, the rule is what was recorded. */
  const tjRows = (()=>{
    const by = {};
    ml.filter(m=>catOf(m.type)==='tajweed').forEach(m=>{
      const k = tajweedRuleName(m.subrule) || typeLabelFor(cfg, m.type);
      by[k] = (by[k]||0) + 1;
    });
    const list = Object.entries(by).sort((a,b)=>b[1]-a[1]);
    if(!list.length) return '';
    const mx = list[0][1];
    return (split?`<div class="bar-group-h">Tajweed</div>`:'') + list.map(([k,n])=>
      `<div class="bar-row"><div class="bar-label">${esc(k)}</div><div class="bar-track"><div class="bar-fill" style="width:${Math.round(n/mx*100)}%;background:var(--tajweed);"></div></div><div class="bar-count">${n}</div></div>`
    ).join('');
  })();
  const group = (ids,label)=>{
    if(!ids.length) return '';
    // Normalised within the group: a full bar means "the most of this kind",
    // not "the most overall". Across groups the lengths are not comparable,
    // which is exactly why they are separated.
    const mx = Math.max(1, ...ids.map(id=>tc[id]));
    return (split?`<div class="bar-group-h">${label}</div>`:'') + ids.map(id=>
      `<div class="bar-row"><div class="bar-label">${typeLabelFor(cfg,id)}</div><div class="bar-track"><div class="bar-fill" style="width:${Math.round(tc[id]/mx*100)}%;background:${typeFill(cfg,id)};"></div></div><div class="bar-count">${tc[id]}</div></div>`
    ).join('');
  };
  return `<div class="charts-row">
    <div class="chart-box"><h4>Mistake types</h4><div class="bar-chart">
      ${group(hifzIds,'Hifz')}${tjRows || group(tajIds,'Tajweed')}
    </div></div>
    ${_rvDonut(t)}
  </div>`;
}

// Pulled out so the empty-state branch above can render it without duplicating.
function _rvDonut(t){
  const corrData = [
    {label:'Lvl 0 · None',   val:t.c0, color:sev('c0').color},
    {label:'Lvl 1 · Repeat', val:t.c1, color:sev('c1').color},
    {label:'Lvl 2 · Hint',   val:t.c2, color:sev('c2').color},
    {label:'Lvl 3 · Taught', val:t.c3, color:sev('c3').color},
    {label:'Other',          val:t.c4, color:'var(--ink2)'},
  ];
  // The ring was drawn against t.total while the slices summed to t.scored, so
  // a session with tajweed marks rendered a ring with an unexplained gap the
  // size of the tajweed count, above a centre number the legend rows did not
  // add up to. Both now count scored mistakes, and the tajweed count is stated
  // beneath rather than being silently absent.
  return `<div class="chart-box"><h4>Teacher intervention</h4><div class="chart-note">How much help was needed per mistake</div>
      <div class="donut-wrap">${donutSVG(corrData,t.scored)}<div class="donut-center"><span class="big">${t.scored}</span><span class="lbl">scored</span></div></div>
      <div class="donut-legend">${corrData.map(d=>`<div class="dl-row"><div class="dl-dot" style="background:${d.color};"></div><span>${d.label} — ${d.val}</span></div>`).join('')}</div>
      ${t.tajweed?`<div class="dl-note">+ ${t.tajweed} tajweed — intervention level does not apply</div>`:''}
    </div>`;
}

// ── Active-filter banner ──────────────────────────────────────────
// Without this the narrowed figures below would look like the session's real
// totals — a filter that changes numbers silently is worse than no filter.
function _rvFilterBar(seg, shown, total){
  if(!seg) return '';
  const o = segOrdered(seg);
  const name = seg.rangeLabel || describeRange(o.startKey, o.endKey) || 'this segment';
  return `<div class="rv-filterbar">
    <span class="rv-filterbar-icon">⧉</span>
    <span>Showing <strong>${esc(name)}</strong> only — ${shown} of ${total} mistakes</span>
    <button onclick="rvFilterSegment(null)">Show all</button>
  </div>`;
}

// ── Work on these next ────────────────────────────────────────────
function _rvFocus(ml, cfg){
  /* Hifz only. The ranking is weight x recurrence x recency, and weight comes
     from the intervention level — which tajweed does not have, so a tajweed
     mistake would enter at the c0 fall-through and be ranked as the mildest
     thing present. Tajweed gets its own list ranked by rule recurrence, which
     is the question actually worth asking of it. */
  const top = focusAyahs((ml||[]).filter(m=>!isTajweedMistake(m, cfg)), 5);
  if(top.length < 2) return '';   // a "top 5" of one is just the mistake list
  return `<div class="rv-focus">
    <div class="rv-focus-title">Work on these next</div>
    <div class="rv-focus-rows">${top.map((f,i)=>{
      const b = sev(f.worst);
      return `<div class="rv-focus-row" onclick="closeModal('reviewModal');navigateToVerse(${f.surah},${f.ayah},1)"
                   title="Jump to ${f.key} in the mushaf">
        <span class="rv-focus-rank">${i+1}</span>
        <span class="rv-focus-ref">${SURAH_NAMES[f.surah-1]||''} <strong>${f.surah}:${f.ayah}</strong></span>
        <span class="rv-focus-words">${esc(f.words.slice(0,3).join(' · '))}</span>
        <span class="rv-focus-n ${b.cls}">${f.hits}&times;</span>
      </div>`;
    }).join('')}</div>
    <div class="rv-focus-note">Ranked by how much help each ayah needed and how often it broke down.</div>
  </div>`;
}

// ── Mistakes grouped by verse, each with its RTL context strip ────
function _rvVerses(ml, cfg, heading, isTajweed){
  const byAyah={};
  ml.forEach(m=>{const k=`${m.surah}:${m.ayah}`;(byAyah[k]=byAyah[k]||[]).push(m);});
  const keys=Object.keys(byAyah).sort((a,b)=>{
    const[as,aa]=a.split(':').map(Number),[bs,ba]=b.split(':').map(Number);
    return as-bs||aa-ba;
  });
  // Collapsed by default: past a handful of mistakes the full list dominates
  // the modal and buries the summary above it. <details> keeps it one tap away
  // with no state to manage and no JS to go stale.
  let h=`<details class="rv-details${isTajweed?' tajweed':''}"${_rvListOpen?' open':''} ontoggle="rvSetListOpen(this.open)"><summary class="rv-summary">
      <span>${esc(heading || 'Mistakes by verse')}</span>
      <span class="rv-summary-n">${ml.length}</span>
      <span class="rv-chev">▾</span>
    </summary><div class="rv-details-body">`;
  keys.forEach(key=>{
    const[sn]=key.split(':').map(Number);
    const ayahM=[...byAyah[key]].sort((a,b)=>a.wordPos-b.wordPos);
    // Header line: just the mistaken words, with … standing in for the gaps
    let wordHtml='', lastPos=0;
    ayahM.forEach(m=>{
      if(m.wordPos>lastPos+1) wordHtml+=`<span class="rv-gap">…</span>`;
      wordHtml+=`<span class="rw-type-tag ${sevForMistake(m,cfg).cls}" style="font-size:1.1em;font-weight:700;${levelWordStyle(m,cfg)}">${m.word}</span> `;
      lastPos=m.wordPos;
    });
    h+=`<div class="review-verse">
      <div class="review-verse-ref">${key} — ${SURAH_NAMES[sn-1]||''}</div>
      <div class="review-verse-arabic">${wordHtml}</div>
      <div>${ayahM.map(m=>_rvMistakeRow(m,cfg)).join('')}</div>
    </div>`;
  });
  return h + `</div></details>`;
}

// ── One mistake: badges, then the word in context ─────────────────
// Severity drives the background (via the shared .sev-N classes) and the
// row's left border; mistake type keeps the text colour and underline as a
// secondary signal. Unlike the mushaf, there's no clash here — this is
// serif text on parchment, not a QCF glyph on a coloured wash.
function _rvMistakeRow(m, cfg){
  // s11: the word in context takes its level colour, like the card's edge.
  const tCol = sevForMistake(m,cfg).color;
  const tBdr = tCol;
  const bef  = (m.context?.before||[]).join(' ');
  const aft  = (m.context?.after ||[]).join(' ');
  /* sevForMistake, not sev(m.correction). A tajweed mistake has no correction,
     so sev() falls to SEVERITY.c0 — green, "recovered unaided" — which is a
     claim no teacher made and the exact fall-through this whole feature exists
     to remove. It survived here because the row reads the field directly
     rather than going through the helper that knows better. */
  const target = `<span class="rv-ctx-target ${sevForMistake(m,cfg).cls}" style="color:${tCol};border-bottom-color:${tBdr};">${m.word}</span>`;
  // dir=rtl: `before` is written first but renders rightmost.
  const ctxHtml = `<div class="rv-ctx">`
    + (bef?`<span class="rv-ctx-side">${bef}</span> `:'')
    + target
    + (aft?` <span class="rv-ctx-side">${aft}</span>`:'')
    + `</div>`;
  return `<div class="rv-mistake rml-item" style="border-left-color:${sevForMistake(m,cfg).color};">
    <div class="rv-mistake-top">
      <span class="m-badge" style="${typeBadgeStyle(cfg,m.type)}">${mTypeLabel(m,cfg)}</span>
      <span class="rv-ref">${m.surah}:${m.ayah}</span>
      ${mistakeTimeText(m)?`<span class="rv-time" title="${mistakeTimeTitle(m)}">${mistakeTimeText(m)}</span>`:''}
      <!-- mLevelText: the letter and its makhraj, or the rule name, in the slot
           the intervention level occupies for memorisation. mCorrLabel here
           printed "Lvl 0 · No intervention" against every tajweed mark and
           threw away the specificity the teacher took the trouble to record. -->
      <span class="m-corr ${isTajweedMistake(m,cfg) ? 'c-tajweed' : corrClass2[m.correction]}" style="font-size:12px;margin-left:auto;">${mLevelText(m,cfg)}</span>
    </div>
    ${ctxHtml}
    ${m.note?`<div class="rml-note" style="padding:0 4px;font-size:12px;">${esc(m.note)}</div>`:''}
  </div>`;
}

// ── Strength card ─────────────────────────────────────────────────
// The arc is a dial rather than a bar: it reads as a gauge, and the value's
// own band colour fills it, so the number and the colour say the same thing.
function strengthArcSVG(v, color){
  const pct = v==null ? 0 : Math.max(0, Math.min(100, v));
  const r=30, C=Math.PI*r;                      // half-circle circumference
  return `<svg viewBox="0 0 76 44" class="str-arc">
    <path d="M8 38 A${r} ${r} 0 0 1 68 38" fill="none" stroke="var(--parchment3)" stroke-width="7" stroke-linecap="round"/>
    <path d="M8 38 A${r} ${r} 0 0 1 68 38" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"
          stroke-dasharray="${(pct/100*C).toFixed(1)} ${C.toFixed(1)}"/>
  </svg>`;
}

// ═══════════════════════════════════════════════════════════════════
// TEXT REPORT — WhatsApp-friendly format, fixed RTL context order
// ═══════════════════════════════════════════════════════════════════
/* ── WHAT THE SESSION WAS FOR ────────────────────────────────────────
   Inferred from what was marked, overridable by the teacher.

   The inference is right almost always and costs nothing to make. But it
   cannot distinguish the two things an EMPTY category means: a tajweed
   session where nothing went wrong, and a hifz session where tajweed was
   simply not being listened for. Those are opposite, and only the teacher
   knows which.

   So the declaration is what turns absence into evidence. Without it, zero
   tajweed mistakes says nothing and the report must stay silent; with it,
   "this was a tajweed session and nothing was marked" is a clean bill worth
   printing.

   Stored only when it DIFFERS from the inference. A field that merely repeats
   what can be derived goes stale the moment a mistake is edited. */
function inferSessionFocus(s){
  const ml = (s && s.mistakes) || [];
  const cfg = (s && s.typeConfig) || null;
  let hifz = false, taj = false;
  ml.forEach(m => { if(isTajweedMistake(m, cfg)) taj = true; else hifz = true; });
  if(hifz && taj) return 'both';
  if(taj) return 'tajweed';
  if(hifz) return 'hifz';
  return null;                    // nothing logged — the inference has no view
}

function sessionFocus(s){
  return (s && s.focus) || inferSessionFocus(s);
}

// I6: one name per thing. The category is Hifz everywhere, beside Tajweed.
const FOCUS_LABEL = {hifz:'Hifz', tajweed:'Tajweed', both:'Hifz & tajweed'};

// ── TOPBAR HIDE / SHOW — body.topbar-hidden pattern ──
function setTopbarHidden(hide){
  document.body.classList.toggle('topbar-hidden', hide);
}

// Spot testing is no longer armed from Settings — it is a segment mode, turned
// on by adding a "+ Spot test" segment. spotState.enabled is set by
// startSegmentSpotTest and cleared by closeSpotTesting.


// The topbar Spots button re-opens a panel that a running test already opened,
// so it appears when a test starts and goes when it ends — it is no longer


// Fully turns the feature off — not just hiding the button, since the
// keyboard shortcut ('a') would otherwise still work with no visible control
// left to explain what just happened.
function toggleAutoscrollEnabled(){
  _applyAutoscrollToggle(!appSettings.autoscrollEnabled);
}

// ── GENERATION LOGIC ─────────────────────────────────────────────
// SURAH_START_PAGES[i] = page number where surah (i+1) begins in the standard
// 604-page Medina mushaf, sourced from quran.com. Used to resolve page→surah.
const SURAH_START_PAGES = [
  1,2,50,77,106,128,151,177,187,208,
  221,235,249,255,262,267,282,293,305,312,
  322,332,342,350,359,367,377,385,396,404,
  411,415,418,428,434,440,446,453,458,467,
  477,483,489,496,499,502,507,511,515,518,
  520,523,526,528,531,534,537,542,545,549,
  551,553,554,556,558,560,562,564,566,568,
  570,572,574,575,577,578,580,582,583,585,
  586,587,587,589,590,591,591,592,593,594,
  595,595,596,596,597,597,598,598,599,599,
  600,600,601,601,601,602,602,602,603,603,
  603,604,604,604,
];

// Exact first verse of each juz (authoritative data from quran.com)
const JUZ_START_VERSES = [
  {s:1,a:1},   {s:2,a:142}, {s:2,a:253}, {s:3,a:93},  {s:4,a:24},
  {s:4,a:148}, {s:5,a:82},  {s:6,a:111}, {s:7,a:88},  {s:8,a:41},
  {s:9,a:93},  {s:11,a:6},  {s:12,a:53}, {s:15,a:1},  {s:17,a:1},
  {s:18,a:75}, {s:21,a:1},  {s:23,a:1},  {s:25,a:21}, {s:27,a:56},
  {s:29,a:46}, {s:33,a:31}, {s:36,a:28}, {s:39,a:32}, {s:41,a:47},
  {s:46,a:1},  {s:51,a:31}, {s:58,a:1},  {s:67,a:1},  {s:78,a:1}
];

// Given a surah:ayah, return the juz number (1-30) it belongs to — no network call needed.
function juzForVerse(surah, ayah){
  for(let j=JUZ_START_VERSES.length-1; j>=0; j--){
    const start = JUZ_START_VERSES[j];
    if(surah > start.s || (surah === start.s && ayah >= start.a)) return j+1;
  }
  return 1;
}

// ── NAVIGATION ───────────────────────────────────────────────────
// loadJuz() guards itself with _isFetchingJuz and returns immediately when a
// fetch is already running, so anything that navigates must wait for the
// current one to finish or it quietly does nothing.
function whenJuzIdle(cb, tries){
  tries = tries===undefined ? 240 : tries;   // ~4s at 60fps, then try anyway
  if(!_isFetchingJuz || tries<=0){ cb(); return; }
  requestAnimationFrame(()=>whenJuzIdle(cb, tries-1));
}

// Awaitable form, for async callers. loadJuz() bails silently when a fetch is
// already in flight, so any request made while the infinite scroller is
// appending a juz is dropped without a trace — which is exactly why tapping a
// spot outside the loaded juz appeared to do nothing at all.
function juzIdle(tries){ return new Promise(res => whenJuzIdle(res, tries)); }

// Draw the right-gutter gold track for the active spot.
// Track runs from first word of spot's start verse to last word of scope-end verse.
// Convert a surah:ayah to its approximate mushaf page number using SURAH_START_PAGES.
// Uses the same linear interpolation as randomSpotFromPage (the inverse direction).
// ── EXACT PAGE BOUNDARIES ─────────────────────────────────────────
// Absolute verse index (1-6236) of the first verse of each mushaf page; entry
// n is page n+1. s39: worked out from the page files in /app/shared/mushaf/
// madinah/ (the 1421H Madinah print), so an ayah counts on the page it is shown
// on. The table from api.quran.com followed the older print on 25 pages, most
// in juz 28 to 30, and 56 ayahs counted on the page beside their own.
// Four copies must agree: here, src/stats.js, "pages" in data/compete.json and
// src/competeData.js, and scripts/mushaf/mushaf-marks.json (page files). Every
// metric uses this one table, whichever mushaf is read. If it changes again,
// saved memorisation maps need TehfizMap.refit.
//
// Hardcoded because page boundaries must be exact, identical on every device,
// and available offline. What replaced it was a linear interpolation across
// each surah's page span — near-exact for the 58 surahs of two pages or fewer,
// and materially wrong across the 20 long surahs that hold 347 of the 604
// pages. Memorization strength is measured per page, so a boundary that
// varied by device could never be compared across sessions or re-scored.
const PAGE_FIRST_VERSE_ABS = [
  1,8,13,24,32,37,45,56,65,69,77,84,91,96,101,109,
  113,120,127,134,142,149,153,161,171,177,184,189,194,198,204,210,
  218,223,227,232,238,241,245,253,256,260,264,267,272,277,282,289,
  290,294,303,309,316,323,331,339,346,355,364,371,377,385,394,402,
  409,415,426,434,442,447,451,459,467,474,480,488,494,500,505,508,
  513,517,520,527,531,538,545,553,559,568,573,580,585,588,595,599,
  607,615,621,628,634,641,648,656,664,669,672,675,679,683,687,693,
  701,706,711,715,720,727,734,740,747,753,760,765,773,778,783,790,
  798,808,817,825,834,842,849,858,863,871,880,884,891,900,908,914,
  920,927,932,936,941,947,955,966,977,985,992,998,1006,1012,1022,1028,
  1036,1042,1050,1059,1075,1085,1092,1098,1104,1110,1114,1118,1125,1133,1142,1150,
  1161,1169,1177,1186,1194,1201,1206,1213,1222,1230,1236,1242,1249,1256,1262,1267,
  1272,1276,1283,1290,1297,1304,1308,1315,1322,1329,1335,1342,1347,1353,1358,1365,
  1371,1379,1385,1390,1398,1407,1418,1426,1435,1443,1453,1462,1471,1479,1486,1493,
  1502,1511,1519,1527,1536,1545,1555,1562,1571,1582,1591,1601,1611,1619,1627,1634,
  1640,1649,1660,1666,1675,1683,1692,1700,1708,1713,1721,1726,1736,1742,1750,1756,
  1761,1769,1775,1784,1793,1803,1818,1834,1854,1873,1893,1908,1916,1928,1936,1944,
  1956,1966,1974,1981,1989,1995,2004,2012,2020,2030,2037,2047,2057,2068,2079,2088,
  2096,2105,2116,2126,2134,2145,2156,2161,2168,2175,2186,2194,2202,2215,2224,2238,
  2251,2262,2276,2289,2302,2315,2327,2346,2361,2386,2400,2413,2425,2436,2447,2462,
  2474,2484,2494,2508,2519,2528,2541,2556,2565,2574,2585,2596,2601,2611,2619,2626,
  2634,2642,2651,2660,2668,2674,2691,2701,2716,2733,2748,2763,2778,2792,2802,2812,
  2819,2823,2828,2835,2845,2850,2853,2858,2867,2876,2888,2899,2911,2923,2933,2952,
  2972,2993,3016,3044,3069,3092,3116,3139,3160,3173,3182,3195,3204,3215,3223,3236,
  3248,3258,3266,3274,3281,3288,3296,3303,3312,3323,3330,3337,3347,3355,3364,3371,
  3379,3386,3393,3404,3415,3425,3434,3442,3451,3460,3470,3481,3489,3498,3504,3515,
  3524,3534,3540,3549,3556,3564,3569,3577,3584,3588,3596,3607,3614,3621,3629,3638,
  3646,3655,3664,3672,3679,3691,3699,3705,3718,3733,3746,3760,3776,3789,3813,3840,
  3865,3891,3915,3942,3971,3987,3997,4013,4032,4054,4064,4069,4080,4090,4099,4106,
  4115,4126,4133,4141,4150,4159,4167,4174,4183,4192,4200,4211,4219,4230,4239,4248,
  4257,4265,4273,4283,4288,4295,4304,4317,4324,4336,4348,4359,4373,4386,4399,4415,
  4433,4454,4474,4487,4496,4506,4516,4525,4531,4539,4546,4557,4565,4575,4584,4593,
  4599,4607,4612,4617,4624,4631,4646,4666,4682,4706,4727,4750,4767,4785,4811,4829,
  4853,4874,4896,4920,4943,4971,4996,5030,5056,5079,5087,5094,5100,5105,5111,5116,
  5126,5130,5136,5143,5151,5156,5162,5169,5178,5186,5193,5200,5209,5218,5223,5230,
  5237,5242,5254,5268,5288,5314,5332,5359,5386,5416,5430,5448,5461,5476,5495,5514,
  5543,5571,5597,5617,5642,5673,5703,5729,5759,5799,5830,5853,5882,5909,5932,5959,
  5990,6016,6042,6068,6093,6119,6136,6152,6177,6194,6208,6222,
];

// Page containing an absolute verse index. Exact: a binary search for the last
// page whose first verse is at or before this one.
function pageForAbs(abs){
  if(!abs || abs < 1) return 1;
  let lo = 0, hi = PAGE_FIRST_VERSE_ABS.length - 1, ans = 0;
  while(lo <= hi){
    const mid = (lo + hi) >> 1;
    if(PAGE_FIRST_VERSE_ABS[mid] <= abs){ ans = mid; lo = mid + 1; }
    else hi = mid - 1;
  }
  return ans + 1;
}

function pageForVerse(surah, ayah){ return pageForAbs(absVerse(surah, ayah)); }

// First and last absolute verse index on a page.
function pageBoundsAbs(pg){
  if(pg < 1 || pg > 604) return null;
  return {first: PAGE_FIRST_VERSE_ABS[pg-1],
          last:  pg < 604 ? PAGE_FIRST_VERSE_ABS[pg] - 1 : 6236};
}

// How much of the mushaf a verse range covers, measured in pages, fractionally.
// Each page contributes the share of ITS verses that fall inside the range, so
// a whole page counts 1 and half of one counts 0.5.
//
// Why fractional rather than counting pages touched: a two-verse sabaq and a
// full page would otherwise both count as one page, and the two-verse one would
// score as though it were ten times more solid than it is.
//
// The share is by verse count within the page, not by words. Verse lengths vary
// enormously ACROSS the Quran, which is the whole reason for moving off a
// per-verse measure — but within a single page they are far more even, so this
// is a good approximation and, unlike words, it is exactly computable offline.
function pageExtent(aAbs, bAbs){
  if(!aAbs || !bAbs) return 0;
  let a = aAbs, b = bAbs;
  if(a > b) [a, b] = [b, a];
  const p1 = pageForAbs(a), p2 = pageForAbs(b);
  let sum = 0;
  for(let p = p1; p <= p2; p++){
    const bd = pageBoundsAbs(p);
    if(!bd) continue;
    const lo = Math.max(a, bd.first), hi = Math.min(b, bd.last);
    if(hi >= lo) sum += (hi - lo + 1) / (bd.last - bd.first + 1);
  }
  return +sum.toFixed(4);
}

// Fractional page extent of a segment, from its verse keys.
function segPageExtent(sg){
  const s = segOrdered(sg || {});
  if(!keyValid(s.startKey) || !keyValid(s.endKey)) return 0;
  return pageExtent(keyAbs(s.startKey), keyAbs(s.endKey));
}

/* Colour of a bar: worst intervention on that page, matching the levels used
   everywhere else so the chart needs no legend of its own. */
function _pageLoadColor(worst){
  if(worst === 'c3') return 'var(--red)';
  if(worst === 'c2') return 'var(--lvl2-orange)';
  if(worst === 'c1') return 'var(--lvl1-yellow)';
  if(worst) return 'var(--ink3)';          // c0 / c4 — recorded, but no help given
  return null;
}

function pageLoadChartHTML(segs, seg, mistakes){
  const pages = segPageLoads(segs, seg, mistakes);
  if(!pages || pages.length < 1) return '';
  const max = Math.max(...pages.map(p=>p.load), 1);

  /* RIGHT TO LEFT ON PURPOSE. The mushaf is read right to left and its pages
     turn that way, so page numbers here rise from right to left (.plc-cols is
     flex-direction: row-reverse): a hafiz reads the chart in the same direction
     as the text and finds a page where they expect it. The axis sits on the
     right because that is the origin edge. Do not "fix" this to left-to-right;
     the line under the bars (.plc-dir, s26) says which way it runs. */
  const bars = pages.map(p=>{
    const pct = p.load > 0 ? Math.max(6, Math.round(p.load / max * 100)) : 0;
    const col = _pageLoadColor(p.worst) || 'var(--border2)';
    const part = p.covered < 0.999 ? ` · ${Math.round(p.covered*100)}% of page in range` : '';
    const tip = p.count
      ? `Page ${p.page} — ${p.count} mistake${p.count===1?'':'s'}, weight ${p.load}${part}`
      : `Page ${p.page} — clean${part}`;
    return `<button class="plc-col${_rvPageFilter===p.page?' sel':''}" title="${esc(tip)}"
              onclick="event.stopPropagation();rvFilterPage(${p.page})">
        <span class="plc-bar-wrap">
          ${p.load>0
            ? `<span class="plc-bar" style="height:${pct}%;background:${col};"></span>`
            : `<span class="plc-clean"></span>`}
        </span>
        <span class="plc-num">${p.page}</span>
      </button>`;
  }).join('');

  const worstPage = pages.reduce((a,p)=>(p.load>(a?a.load:0)?p:a), null);
  const caption = worstPage && worstPage.load > 0
    ? `heaviest on page ${worstPage.page}`
    : 'no mistakes recorded';

  return `<div class="plc" title="Weighted mistakes per page. Bar height uses the same level weights as the strength score; colour is the worst intervention on that page. Pages run right to left, as the mushaf does.">
    <div class="plc-head"><span>MISTAKES PER PAGE</span><span class="plc-cap">${esc(caption)}</span></div>
    <div class="plc-plot">
      <div class="plc-cols">${bars}</div>
      <div class="plc-axis"><span>${max}</span><span>0</span></div>
    </div>
    <div class="plc-dir"><span aria-hidden="true">\u2190</span> Mushaf page \u00b7 right to left, as the pages turn</div>
  </div>`;
}

// Both of these render in the READER's own timezone and date format, from the
// stored UTC instant. `dateYMD` (the teacher's calendar day) is still written
// into every session as a stable fallback, but display follows the machine —
// a changed timezone is rare enough that the occasional day shift is expected
// behaviour rather than a bug.
// Clock time the session began, in the reader's zone. Sessions previously
// showed only a date and a duration, so two sessions on the same day were
// indistinguishable.
function sessionTimeText(sess){
  if(!sess?.isoDate) return '';
  const d=new Date(sess.isoDate);
  return isNaN(d) ? '' : d.toLocaleTimeString(undefined,tehfizTimeOpts());
}

// Clock time of a single mistake, in the reader's zone.
// `timerStamp` (elapsed time into the session) is recorded on every mistake but
// was never displayed anywhere. It's more meaningful than the wall clock when
// reviewing — "12 minutes in" says something "21:51" doesn't — so it rides
// along in the tooltip.
function mistakeTimeTitle(m){
  const t = mistakeTimeText(m);
  return m?.timerStamp ? `Logged at ${t} · ${m.timerStamp} into the session` : `Logged at ${t}`;
}

function mistakeTimeText(m){
  if(m?.isoTime){
    const d=new Date(m.isoTime);
    if(!isNaN(d)) return d.toLocaleTimeString(undefined,tehfizTimeOpts());
  }
  return m?.time||'';
}

// ═══════════════════════════════════════════════════════════════════
// UTILS
// ═══════════════════════════════════════════════════════════════════
function toAr(n){return n.toString().replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);}

function esc(s){return(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}

/* ═══ TehfizTheme ════════════════════════════════════════════════════════
   Self-contained: namespace window.TehfizTheme, storage key 'tehfiz_theme',
   DOM container #themeChoice. Shared verbatim between both apps. The key is
   shared too, deliberately: both apps live on tehfiz.com, so a teacher who
   picks a theme sees it in the viewer they open from the students panel. */
(function(){
  var KEY = 'tehfiz_theme';
  var THEMES = [
    { id:'graphite', name:'Graphite', note:'Default',  sw:['#17191c','#626973','#f5f5f3'] },
    { id:'lapis',    name:'Lapis',    note:'Blue accents',  sw:['#17191c','#3a5585','#f5f5f3'] },
    { id:'mulberry', name:'Mulberry', note:'Plum accents',  sw:['#17191c','#6a3f5c','#f5f5f3'] },
    { id:'classic',  name:'Gold',     note:'Gold accents', sw:['#17191c','#a38759','#f5f5f3'] }
  ];
  function valid(id){ return THEMES.some(function(t){ return t.id === id; }); }
  function get(){
    var t = null;
    try { t = localStorage.getItem(KEY); } catch(e) {}
    return valid(t) ? t : 'graphite';
  }
  function apply(id){
    // Graphite is bare :root — no attribute, so a stale attribute cannot linger.
    if (id === 'graphite') document.documentElement.removeAttribute('data-tz-theme');
    else document.documentElement.setAttribute('data-tz-theme', id);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--chrome').trim());
  }
  function set(id){
    if (!valid(id)) return;
    try { localStorage.setItem(KEY, id); } catch(e) {}
    apply(id); render();
  }
  function esc(x){ return String(x).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function render(){
    var el = document.getElementById('themeChoice');
    if (!el) return;
    var cur = get();
    el.innerHTML = THEMES.map(function(t){
      return '<button type="button" class="tz-theme-opt' + (t.id === cur ? ' on' : '') + '" data-tz="' + t.id + '"' +
        ' aria-pressed="' + (t.id === cur) + '">' +
        '<span class="tz-theme-sw">' + t.sw.map(function(c){ return '<i style="background:' + c + '"></i>'; }).join('') + '</span>' +
        '<span class="tz-theme-name">' + esc(t.name) + '<small>' + esc(t.note) + '</small></span></button>';
    }).join('');
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('.tz-theme-opt');
    if (b && b.dataset.tz) set(b.dataset.tz);
  });
  // Another tab changed it — follow, so the two apps never disagree for long.
  window.addEventListener('storage', function(e){ if (e.key === KEY) { apply(get()); render(); } });
  apply(get());
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
  window.TehfizTheme = { get:get, set:set, render:render, list:function(){ return THEMES.map(function(t){ return t.id; }); } };
})();

/* ═══ TehfizPageStyle ════════════════════════════════════════════════════
   How the mushaf page is framed: 'islimi' (default — the arabesque
   illumination drawn by tehfiz-ornament.js, with a shamsa medallion on the
   opening pages), 'quiet' (hairline frame, arch openings) or, since s7,
   'continuous' (no frame, header or gap on screen: each page runs into the
   next under a thin rule with its number, for unbroken reading and
   autoscroll). Paper never uses 'continuous' (TehfizPrint). 'madani', the
   lattice style of s3, is read as 'islimi'.
   Storage key 'tehfiz_page_style', shared by both apps like the theme.
   Applied as <html data-tz-page>; everything it changes is CSS (see
   tehfiz-shared.css, MUSHAF PAGE STYLE), so switching needs no re-render.
   DOM container #pageStyleChoice. */
(function(){
  var KEY = 'tehfiz_page_style';
  var STYLES = [
    { id:'islimi', name:'Illuminated', note:'Arabesque border' },
    { id:'quiet',  name:'Quiet',  note:'Hairline frame' },
    { id:'continuous', name:'Continuous', note:'No page breaks' }
  ];
  var printing = false;
  function valid(id){ return STYLES.some(function(t){ return t.id === id; }); }
  function get(){
    var t = null;
    try { t = localStorage.getItem(KEY); } catch(e) {}
    if (t === 'madani') t = 'islimi';
    return valid(t) ? t : 'islimi';
  }
  function apply(id){
    document.documentElement.setAttribute('data-tz-page', printing && id === 'continuous' ? 'islimi' : id);
  }
  // The framed style to return to when Continuous is switched off in View.
  var FRAMED_KEY = 'tehfiz_page_style_framed';
  function lastFramed(){
    var t = null;
    try { t = localStorage.getItem(FRAMED_KEY); } catch(e) {}
    return (t === 'islimi' || t === 'quiet') ? t : 'islimi';
  }
  function set(id){
    if (!valid(id)) return;
    var a = _tzCaptureWordAnchor();
    try { localStorage.setItem(KEY, id); if (id !== 'continuous') localStorage.setItem(FRAMED_KEY, id); } catch(e) {}
    apply(id); render();
    // Page heights change with the style (Continuous drops header, footer
    // and gap), so re-measure and put the reader back on the same place.
    _tzRelayoutMushaf(a);
  }
  function forPrint(on){ printing = !!on; apply(get()); }
  function setContinuous(on){
    // Users who picked Quiet before s9 never wrote FRAMED_KEY: remember the
    // framed style they are leaving so Framed brings it back.
    if (on) { var cur = get(); if (cur === 'islimi' || cur === 'quiet') { try { localStorage.setItem(FRAMED_KEY, cur); } catch(e) {} } }
    set(on ? 'continuous' : lastFramed());
  }
  /* View (s41): one question, how the pages lie: one page, two side by side
     (TehfizSpread) or continuous. Before, Framed / Continuous and One / Two
     were two rows, and Two did nothing while Continuous was on. One and Two
     bring back whichever framed style was last chosen in Settings. */
  function viewBtns(cls, noTwo){
    var two = !!window.TehfizSpread && TehfizSpread.get() === 'two', now = get() === 'continuous' ? 'continuous' : two ? 'two' : 'one';
    if (noTwo && now === 'two') now = 'one';
    return [['one', 'One page'], ['two', 'Two pages'], ['continuous', 'Continuous']].filter(function(o){ return !(noTwo && o[0] === 'two'); }).map(function(o){
      return '<button type="button" class="' + cls + '" data-tzpv="' + o[0] + '" data-tzh="pages" aria-pressed="' + (o[0] === now) + '">' + o[1] + '</button>';
    }).join('');
  }
  function choose(v){
    if ((get() === 'continuous') !== (v === 'continuous')) setContinuous(v === 'continuous');
    if (v !== 'continuous' && window.TehfizSpread && TehfizSpread.get() !== v) TehfizSpread.set(v);
    renderView();
  }
  function renderView(){
    var el = document.getElementById('viewPagesChoice');
    if (el) el.innerHTML = viewBtns('vc-btn tz-vseg');
  }
  function render(){
    renderView();
    var el = document.getElementById('pageStyleChoice');
    if (!el) return;
    var cur = get();
    el.innerHTML = STYLES.map(function(t){
      return '<button type="button" class="tz-theme-opt tz-page-opt' + (t.id === cur ? ' on' : '') + '" data-tzp="' + t.id + '"' +
        ' aria-pressed="' + (t.id === cur) + '"><span class="tz-page-sw ' + t.id + '"></span>' +
        '<span class="tz-theme-name">' + t.name + '<small>' + t.note + '</small></span></button>';
    }).join('');
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('.tz-page-opt');
    if (b && b.dataset.tzp) set(b.dataset.tzp);
    var v = e.target.closest && e.target.closest('[data-tzpv]');
    if (v) choose(v.dataset.tzpv);
  });
  window.addEventListener('storage', function(e){ if (e.key === KEY) { apply(get()); render(); } });
  apply(get());
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
  window.TehfizPageStyle = { get:get, set:set, setContinuous:setContinuous, render:render, renderView:renderView, viewBtns:viewBtns, forPrint:forPrint };
})();

/* ═══ TehfizSpread (s33) ═══════════════════════════════════════════════
   One page or two pages side by side, as an open printed mushaf: odd pages
   on the right, even pages on the left, whichever page a juz starts on (a
   juz that starts on an even page starts on the left, with the right side
   empty). Storage key 'tehfiz_page_spread' ('two' | 'one'), shared by both
   apps. Two pages need a framed style (not Continuous), the mushaf view and
   a page area at least SPREAD_MIN_W wide; otherwise one page shows and the
   setting waits. Applied as <html data-tz-spread>; #pageContent becomes a
   two-column grid written right to left, and each page is put in its column
   by number (style.gridColumn), so a juz added above or below falls in place.
   Each app's computeMushafZoomMetrics halves the width while active(), so
   Text size and Fit work on each page of the pair. Controls: #pageSpreadChoice
   (Settings), and View, through TehfizPageStyle.viewBtns. */
(function(){
  var KEY = 'tehfiz_page_spread';
  var SPREAD_MIN_W = 640;
  function get(){ var t = null; try { t = localStorage.getItem(KEY); } catch(e) {} return t === 'two' ? 'two' : 'one'; }
  function panelW(){
    var p = document.getElementById('pageContent'); if (!p) return 0;
    var cs = getComputedStyle(p);
    return p.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
  }
  function active(){
    if (get() !== 'two') return false;
    if (window.TehfizPageStyle && TehfizPageStyle.get() === 'continuous') return false;
    if (typeof viewMode !== 'undefined' && viewMode !== 'mushaf') return false;
    return panelW() >= SPREAD_MIN_W;
  }
  function place(){
    var p = document.getElementById('pageContent'); if (!p) return;
    for (var i = 0; i < p.children.length; i++) {
      var c = p.children[i], m = /^pg-(\d+)$/.exec(c.id || '');
      var col = m && c.classList.contains('mushaf-page') ? (+m[1] % 2 ? '1' : '2') : '1 / -1';
      if (c.style.gridColumn !== col) c.style.gridColumn = col;
    }
  }
  var shown = null, mo = null, q = 0;
  function sync(){
    q = 0;
    var on = active();
    if (on) place();
    if (on !== shown) {
      var a = shown === null ? null : _tzCaptureWordAnchor();
      if (on) document.documentElement.setAttribute('data-tz-spread', ''); else document.documentElement.removeAttribute('data-tz-spread');
      if (shown !== null) _tzRelayoutMushaf(a);
      shown = on;
    }
    var p = document.getElementById('pageContent');
    if (p && !mo && window.MutationObserver) { mo = new MutationObserver(function(){ if (shown) place(); }); mo.observe(p, { childList: true }); }
  }
  function soon(){ if (!q) q = requestAnimationFrame(sync); }
  function set(v){
    try { localStorage.setItem(KEY, v === 'two' ? 'two' : 'one'); } catch(e) {}
    render();
    sync();
    if (v === 'two' && !active() && typeof showToast === 'function') {
      showToast(window.TehfizPageStyle && TehfizPageStyle.get() === 'continuous' ? 'Two pages needs Framed pages' : 'Two pages needs a wider window: showing one for now');
    }
  }
  function btns(cls){
    var two = get() === 'two';
    return '<button type="button" class="' + cls + '" data-tzsp="one" aria-pressed="' + !two + '">One page</button>' +
           '<button type="button" class="' + cls + '" data-tzsp="two" aria-pressed="' + two + '">Two pages</button>';
  }
  function render(){
    if (window.TehfizPageStyle) TehfizPageStyle.renderView();   // View asks it together with Continuous
    var st = document.getElementById('pageSpreadChoice');
    if (st) st.innerHTML = btns('vc-btn tz-vseg');
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-tzsp]');
    if (b) set(b.dataset.tzsp);
    // Framed / Continuous changes whether two pages can show
    if (e.target.closest && e.target.closest('[data-tzpv], .tz-page-opt')) setTimeout(soon, 0);
  });
  window.addEventListener('resize', soon);
  window.addEventListener('storage', function(e){ if (e.key === KEY) { render(); soon(); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ render(); soon(); }); else { render(); soon(); }
  // the page area changes width without a window resize (the sessions panel, the mushaf loading)
  setInterval(function(){ if (get() === 'two' && active() !== shown) soon(); }, 1000);
  window.TehfizSpread = { get: get, set: set, active: active, sync: sync, render: render, buttons: btns };
})();

/* ═══ TehfizMode ═════════════════════════════════════════════════════════
   Light, Dark, or Device (follow the system; the default since s32). Storage key
   'tehfiz_mode', shared by both apps like the theme. Applied as
   <html data-tz-mode="dark"> — absent means light. Each app's <head>
   bootstrap applies it before first paint; this keeps it current and draws
   the picker in #modeChoice. */
(function(){
  var KEY = 'tehfiz_mode';
  var MODES = [
    { id:'light',  name:'Light' },
    { id:'dark',   name:'Dark' },
    { id:'device', name:'Device' }
  ];
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function valid(id){ return MODES.some(function(m){ return m.id === id; }); }
  function get(){
    var t = null;
    try { t = localStorage.getItem(KEY); } catch(e) {}
    return valid(t) ? t : 'device';
  }
  function isDark(){ var m = get(); return m === 'dark' || (m === 'device' && !!(mq && mq.matches)); }
  /* Paper is white. The print stylesheets force a white page, but everything
     cloned onto it still took the dark tokens — pale text and dark cards on
     white (s5). So for the length of a print the page is in light mode, and
     goes back afterwards. Covers every print path in both apps, including
     Ctrl+P: the report, the parent report, the viewer's log, invoices. */
  var printing = false;
  function printLight(on){
    printing = !!on;
    apply();
  }
  function apply(){
    if (isDark() && !printing) document.documentElement.setAttribute('data-tz-mode', 'dark');
    else document.documentElement.removeAttribute('data-tz-mode');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--chrome').trim() || '#17191c');
  }
  function set(id){
    if (!valid(id)) return;
    try { localStorage.setItem(KEY, id); } catch(e) {}
    apply(); render();
  }
  function render(){
    var el = document.getElementById('modeChoice');
    if (!el) return;
    var cur = get();
    el.innerHTML = MODES.map(function(m){
      return '<button type="button" class="tz-theme-opt tz-mode-opt' + (m.id === cur ? ' on' : '') + '" data-tzm="' + m.id + '"' +
        ' aria-pressed="' + (m.id === cur) + '"><span class="tz-mode-sw ' + m.id + '"></span>' +
        '<span class="tz-theme-name">' + m.name + '</span></button>';
    }).join('');
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('.tz-mode-opt');
    if (b && b.dataset.tzm) set(b.dataset.tzm);
  });
  window.addEventListener('storage', function(e){ if (e.key === KEY) { apply(); render(); } });
  if (mq) { var on = function(){ if (get() === 'device') apply(); };
    if (mq.addEventListener) mq.addEventListener('change', on); else if (mq.addListener) mq.addListener(on); }
  apply();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
  window.addEventListener('beforeprint', function(){ printLight(true); });
  window.addEventListener('afterprint', function(){ printLight(false); });
  /* afterprint is skipped by some browsers when the dialog is cancelled; the
     next touch or key on the page puts the mode back in that case. */
  ['pointerdown', 'keydown'].forEach(function(t){
    document.addEventListener(t, function(){ if (printing) printLight(false); }, true);
  });
  window.TehfizMode = { get:get, set:set, isDark:isDark, render:render, printLight:printLight };
})();

/* ═══ TehfizLines ═══════════════════════════════════════════════════════
   Line spacing: the height of a mushaf line in em, on a slider (s43).
   PRINT is the printed page's own spacing. Measured 27 Dec 2026 on eleven
   pages of the 1421H Madinah print (the scan QUL proofreads against): line to
   line is 0.111 to 0.112 of the text's width on every one, which is 2.1em
   here. A photo of the 16-line Taj print gives the same 2.1.
   Storage key 'tehfiz_line_spacing', shared by both apps: a number, or one of
   the two names used before s43, 'compact' (2.2) and 'printed' (2.55, which had
   that name without having been measured). Nothing stored = PRINT.
   Applied as --msl-h on <html>, and data-tz-lines="compact" when the Islimi
   border drawn for the shorter page is the nearer one. Paper keeps 2.55em, so
   printed reports stay as they were (TehfizPrint).
   Sliders are any .tz-ls element (row()): View, the phone's menu, Settings. */
(function(){
  var KEY = 'tehfiz_line_spacing', PRINT = 2.1, MIN = 2, MAX = 2.6, PAPER = 2.55, OLD = { compact:2.2, printed:2.55 };
  var printing = false, live = null, anchor = null, frame = 0, done = 0;
  function get(){
    var v = null;
    try { v = localStorage.getItem(KEY); } catch(e) {}
    v = OLD[v] || parseFloat(v);
    return v >= MIN && v <= MAX ? v : PRINT;
  }
  function em(){ return printing ? PAPER : live || get(); }
  function apply(){
    var d = document.documentElement, v = em();
    d.style.setProperty('--msl-h', v + 'em');
    if (v < 2.38) d.setAttribute('data-tz-lines', 'compact'); else d.removeAttribute('data-tz-lines');
  }
  function sync(){
    var v = live || get();
    document.querySelectorAll('.tz-ls').forEach(function(el){
      var r = el.querySelector('input'), b = el.querySelector('button');
      if (+r.value !== v) r.value = v;
      r.setAttribute('aria-valuetext', v === PRINT ? 'As printed' : Math.abs(Math.round((v / PRINT - 1) * 100)) + '% ' + (v < PRINT ? 'closer' : 'wider') + ' than the print');
      b.setAttribute('aria-pressed', v === PRINT);
    });
  }
  /* While the thumb moves: one relayout a frame, always back to the word that
     was at the top when it was picked up. Saved when it is let go. */
  function show(v){
    if (!anchor) anchor = _tzCaptureWordAnchor();
    live = Math.min(MAX, Math.max(MIN, Math.round(v * 100) / 100));
    sync();
    if (!frame) frame = requestAnimationFrame(function(){ frame = 0; apply(); _tzRelayoutMushaf(anchor); });
    clearTimeout(done);
    done = setTimeout(save, 600);
  }
  function save(){
    clearTimeout(done);
    if (live === null) return;
    try { localStorage.setItem(KEY, String(live)); } catch(e) {}
    live = null;
    (function rest(){ if (frame) setTimeout(rest, 50); else setTimeout(function(){ if (live === null && !frame) anchor = null; }, 120); })();
  }
  function row(btn){
    var v = live || get();
    return '<span class="tz-ls"><input type="range" min="' + MIN + '" max="' + MAX + '" step="0.05" value="' + v + '" list="tzLsMark" aria-label="Line spacing"' +
      ' title="Space between the lines"><button type="button" class="' + btn + '" aria-pressed="' + (v === PRINT) + '" title="The spacing of the printed page">As printed</button></span>';
  }
  function render(){
    if (!document.getElementById('tzLsMark')) document.body.insertAdjacentHTML('beforeend', '<datalist id="tzLsMark"><option value="' + PRINT + '"></option></datalist>');
    var v = document.getElementById('viewPagesChoice'), box = v && v.closest('.view-controls');
    if (box && !document.getElementById('linesControls'))
      box.insertAdjacentHTML('beforebegin', '<div class="view-controls" id="linesControls"><span class="tzh-vp-l">LINE SPACING</span>' + row('vc-btn') + '</div>');
    var st = document.getElementById('lineSpacingChoice');
    if (st && !st.firstChild) st.innerHTML = row('vc-btn');
    sync();
  }
  function forPrint(on){ printing = !!on; apply(); }
  document.addEventListener('input', function(e){ if (e.target.closest && e.target.closest('.tz-ls')) show(+e.target.value); });
  document.addEventListener('change', function(e){ if (e.target.closest && e.target.closest('.tz-ls')) save(); });
  document.addEventListener('click', function(e){ if (e.target.closest && e.target.closest('.tz-ls button')) { show(PRINT); save(); } });
  window.addEventListener('storage', function(e){ if (e.key === KEY) { apply(); sync(); _tzRelayoutMushaf(null); } });
  window.TehfizLines = { get:get, em:em, row:row, render:render, forPrint:forPrint };
  apply();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
})();

/* ═══ TehfizClock ═══════════════════════════════════════════════════════
   12-hour (default) or 24-hour, for every clock time in both apps (s32).
   Storage key 'tehfiz_clock'. DOM: #clockChoice. A change fires
   'tehfiz-clock' on window, so a view that is open can redraw its times. */
(function(){
  var KEY = 'tehfiz_clock';
  var OPTS = [ { id:'12', name:'12-hour', note:'5:30 PM' }, { id:'24', name:'24-hour', note:'17:30' } ];
  function get(){ return tehfizHour12() ? '12' : '24'; }
  function set(id){
    if (id !== '12' && id !== '24') return;
    try { localStorage.setItem(KEY, id); } catch(e) {}
    render();
    try { window.dispatchEvent(new Event('tehfiz-clock')); } catch(e) {}
  }
  function render(){
    var el = document.getElementById('clockChoice');
    if (!el) return;
    var cur = get();
    el.innerHTML = OPTS.map(function(o){
      return '<button type="button" class="tz-theme-opt tz-clock-opt' + (o.id === cur ? ' on' : '') + '" data-tzc="' + o.id + '"' +
        ' aria-pressed="' + (o.id === cur) + '"><span class="tz-theme-name">' + o.name + '<small>' + o.note + '</small></span></button>';
    }).join('');
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('.tz-clock-opt');
    if (b && b.dataset.tzc) set(b.dataset.tzc);
  });
  window.addEventListener('storage', function(e){ if (e.key === KEY) { render(); try { window.dispatchEvent(new Event('tehfiz-clock')); } catch(x) {} } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
  window.TehfizClock = { get:get, set:set, render:render };
})();

/* After a setting changes the height of every page (page style, line
   spacing): re-measure buffers, frames and the reserved off-screen height,
   then put the reader back on the place captured BEFORE the change.
   applyMushafZoomToDOM restores its own anchor a frame later, taken after the
   change, so ours is applied after that. */
function _tzRelayoutMushaf(anchor){
  if (typeof applyMushafZoomToDOM !== 'function' || typeof computeMushafZoomMetrics !== 'function') return;
  if (!document.getElementById('pageContent')) return;
  applyMushafZoomToDOM(computeMushafZoomMetrics());
  window.dispatchEvent(new Event('tehfiz-relayout'));   // s44: spot numbers and past mistakes are drawn again
  if (anchor) requestAnimationFrame(function(){ requestAnimationFrame(function(){ _tzRestoreWordAnchor(anchor); }); });
}
/* The reader's place as the first word whose top is in view, and how far
   down the view it sits. Zoom anchors on a fraction of the page, which is
   right when everything scales together; a setting that drops the page header
   or changes line spacing moves text within the page, so that fraction landed
   a line off (measured 26 Oct). A word is exact. */
function _tzCaptureWordAnchor(){
  var panel = document.getElementById('pageContent');
  if (!panel) return null;
  var pr = panel.getBoundingClientRect();
  var words = panel.querySelectorAll('.qcf-word');
  for (var i = 0; i < words.length; i++) {
    var r = words[i].getBoundingClientRect();
    if (r.height && r.top >= pr.top) return { el: words[i], off: r.top - pr.top };
  }
  return null;
}
function _tzRestoreWordAnchor(a){
  var panel = document.getElementById('pageContent');
  if (!panel || !a || !a.el || !a.el.isConnected) return;
  var pr = panel.getBoundingClientRect();
  panel.scrollTop += (a.el.getBoundingClientRect().top - pr.top) - a.off;
}

/* ═══ TehfizPrint ═══════════════════════════════════════════════════════
   What paper always gets, whatever is chosen on screen (s7): light colours,
   framed pages (Continuous prints as Illuminated), lines as printed.
   begin()/end() wrap a print; the report builder calls them itself because
   it measures pages while building, before the dialog opens. Ctrl+P is
   covered by beforeprint/afterprint, and a cancelled dialog that skips
   afterprint by the next key or touch, as in TehfizMode. */
(function(){
  var on = false, anchor = null;
  function begin(){
    if (on) return;
    on = true;
    anchor = _tzCaptureWordAnchor();
    if (window.TehfizMode && TehfizMode.printLight) TehfizMode.printLight(true);
    if (window.TehfizPageStyle) TehfizPageStyle.forPrint(true);
    if (window.TehfizLines) TehfizLines.forPrint(true);
  }
  function end(){
    if (!on) return;
    on = false;
    if (window.TehfizMode && TehfizMode.printLight) TehfizMode.printLight(false);
    if (window.TehfizPageStyle) TehfizPageStyle.forPrint(false);
    if (window.TehfizLines) TehfizLines.forPrint(false);
    var a = back = anchor;
    _tzRelayoutMushaf(a);
    anchor = null;
  }
  /* s44: some browsers say the print is over, or that the window has a new size,
     while the page is still in its print clothes and the mushaf is hidden. It
     was then sized to nothing. Size it again once the screen is back. */
  var back = null, paper = window.matchMedia && matchMedia('print');
  if (paper && paper.addEventListener) paper.addEventListener('change', function(e){
    if (!e.matches && !on) requestAnimationFrame(function(){ _tzRelayoutMushaf(back); back = null; });
  });
  window.addEventListener('beforeprint', begin);
  window.addEventListener('afterprint', end);
  ['pointerdown', 'keydown'].forEach(function(t){
    document.addEventListener(t, function(){ if (on) end(); }, true);
  });
  window.TehfizPrint = { begin:begin, end:end, active:function(){ return on; } };
})();

/* Pages 1-2 keep the height of every other page. Their spacer blocks were
   sized from the line count alone, which left the opening pages taller than
   the rest — more so once the medallion or arch took more room than the lines
   it holds. Here the two spacers are resized to whatever makes the body's
   content exactly 15 lines tall, measured, so it holds for either page style,
   any zoom and the surah title above. A ResizeObserver re-fits after zoom or
   font loading; only the spacers change, and only when off by a pixel, so it
   settles at once. Works for every render path (normal, virtualised, upgrade)
   because it watches for .msb-opening bodies rather than being called. */
(function(){
  if (typeof ResizeObserver === 'undefined' || typeof MutationObserver === 'undefined') return;
  function fit(body){
    var bufs = body.querySelectorAll(':scope > .msl-buffer');
    // s30: never a printed copy. It is built while the print area is hidden,
    // where every height reads 0, and this made its spacers a whole page tall:
    // pages 1-2 printed as a caption alone, then the page over two sheets.
    // printReport sizes a copy's spacers from the live page instead.
    if (!bufs.length || !body.isConnected || body.closest('#printRoot')) return;
    var cs = getComputedStyle(body), font = parseFloat(cs.fontSize) || 26;
    var used = 0;
    for (var i = 0; i < bufs.length; i++) used += bufs[i].getBoundingClientRect().height;
    var inner = body.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var spare = Math.max(0, STANDARD_LINES_PER_PAGE * mslLineEm() * font - (inner - used));
    var top = Math.round(spare / 2), want = [top, Math.round(spare - top)];
    for (var j = 0; j < bufs.length && j < 2; j++) {
      if (Math.abs(bufs[j].getBoundingClientRect().height - want[j]) >= 1) bufs[j].style.height = want[j] + 'px';
    }
  }
  var ro = new ResizeObserver(function(entries){ entries.forEach(function(e){ fit(e.target); }); });
  var seen = new WeakSet();
  function scan(root){
    var list = root.querySelectorAll ? root.querySelectorAll('.msb-opening') : [];
    for (var i = 0; i < list.length; i++) if (!seen.has(list[i]) && !list[i].closest('#printRoot')) { seen.add(list[i]); ro.observe(list[i]); fit(list[i]); }
  }
  new MutationObserver(function(muts){
    muts.forEach(function(m){ m.addedNodes.forEach(function(n){ if (n.nodeType === 1) { if (n.classList.contains('msb-opening')) scan(n.parentNode); else scan(n); } }); });
  }).observe(document.documentElement, { childList:true, subtree:true });
  if (document.readyState !== 'loading') scan(document); else document.addEventListener('DOMContentLoaded', function(){ scan(document); });
})();
