/* PEARL App — core: storage, API, offline sync, helpers
 * Developed by Joy P. Bacala, Samal Senior High School */
(function () {
  'use strict';
  var P = window.P = {};
  P.VERSION = '1.9.1';
  P.views = {};
  P.DEV = 'Joy P. Bacala';
  P.LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
  P.STEP_NAMES = [['📖', 'Words'], ['📰', 'Read'], ['✅', 'Quiz'], ['✍️', 'Write'], ['🎙️', 'Speak']];

  P.DEFAULT_SETTINGS = {
    appName: 'PEARL', programFull: 'Proficiency in English and Reading Literacy Program',
    tagline: 'Reading with purpose, speaking with confidence.',
    schoolName: 'Samal Senior High School', schoolId: '', schoolAddress: 'Sitio Pasig, Brgy. Peñaplata, District II, Island Garden City of Samal',
    region: 'Davao Region', division: 'Schools Division of Island Garden City of Samal', schoolYear: '2026–2027',
    programLogo: '', schoolLogo: '', depedSeal: '',
    levelAlias: { Beginner: 'Emerging', Intermediate: 'Developing', Advanced: 'At Grade Level' },
    totalDays: 40, releasedDay: 40, unlockMode: 'sequential', showTimer: true, stepMinutes: 5,
    minWords: { Beginner: 8, Intermediate: 15, Advanced: 25 }, targetAudioSec: 60, maxAudioSec: 180,
    points: { written: 50, audio: 50, monthly: 50 }, passPct: 75, placement: { Intermediate: 50, Advanced: 80 },
    watchName: 'WATCH', watchFull: 'We Advocate Time Consciousness and Honesty',
    coordinator: '', coordinatorTitle: 'PEARL Program Coordinator', principal: '', principalTitle: 'School Principal',
    programStart: '',
    deviceLock: true, onePerPhone: true, sharedDevices: [], protect: true, pauseOnLeave: true, maxLeavesTest: 3,
    schedule: { mode: 'manual', start: '', time: '07:30', days: [1, 2, 3, 4, 5], skip: [], tz: '' }, maxPerDay: 0,
    grades: ['11', '12'], interp: null, skillMap: ['vocab', 'literal', 'inferential', 'kc', 'kc'], masteryPct: 75, supportPct: 50,
    subjects: ['en', 'fil'], subjectNames: { en: 'English', fil: 'Filipino' }, shuffleTests: true
  };
  /* PEARL Implementation Manual — Scoring and Interpretation (Percentage Score = correct ÷ items × 100) */
  P.PEARL_INTERP = { mode: 'pearl', bands: [
    { min: 0, name: 'Emerging', level: 'Beginner', desc: 'Experiences significant difficulty in comprehension and finds it challenging to synthesize ideas from texts, requiring targeted support.' },
    { min: 51, name: 'Developing', level: 'Intermediate', desc: 'Demonstrates basic understanding and can interpret texts effectively given minimal instruction.' },
    { min: 76, name: 'At Grade Level', level: 'Advanced', desc: 'Exhibits adequate mastery of texts and can interpret complex significant ideas smoothly without teacher support.' }
  ] };
  P.SKILLS = [
    ['vocab', 'Vocabulary', '#7C3AED'], ['literal', 'Literal Comprehension', '#0E9F8E'], ['inferential', 'Inferential Comprehension', '#2F6FE0'],
    ['kc', 'Knowledge Construction', '#E0662A'], ['rc', 'Reading Comprehension (general)', '#C2185B']
  ];
  /* v1.6.2: grade levels (Kinder to Grade 12) — a school sets which ones it offers */
  P.GRADE_ALL = ['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
  P.gradeOf = function (g) { var s = String(g == null ? '' : g).trim(); if (/^k/i.test(s)) return 'K'; var m = /(\d{1,2})/.exec(s); return m ? String(Number(m[1])) : ''; };
  P.gradeName = function (g) { return g === 'K' ? 'Kindergarten' : 'Grade ' + g; };
  P.gradesOffered = function () { var g = (P.state.settings.grades || P.DEFAULT_SETTINGS.grades || []).map(P.gradeOf).filter(Boolean); return P.GRADE_ALL.filter(function (x) { return g.indexOf(x) >= 0; }); };
  P.forLearner = function (A, st) { // is this test meant for this learner (level and grade)? (v1.8: the level of the test's subject)
    var lv = A.levels || ['ALL'], gr = A.grades || ['ALL'], my = P.lvOf(st, P.subjOf(A));
    return (lv.indexOf('ALL') >= 0 || (my && lv.indexOf(my) >= 0)) && (gr.indexOf('ALL') >= 0 || gr.indexOf(P.gradeOf(st.grade)) >= 0);
  };
  /* ---------------- v1.8: two tracks — English and Filipino ----------------
     A learner has an English level (level, cycle, cycleAt) and a Filipino level (levelFil, cycleFil, cycleAtFil).
     Lessons and tests carry subject 'en' (default) or 'fil'. The "lens" shows a learner as seen in one subject. */
  P.SUBJECTS = { en: 'English', fil: 'Filipino' };
  P.subjects = function () { var a = P.state.settings.subjects; a = (a && a.length ? a : ['en']).filter(function (k) { return P.SUBJECTS[k]; }); return a.length ? a : ['en']; };
  P.hasFil = function () { return P.subjects().indexOf('fil') >= 0; };
  P.subjOf = function (x) { return (x && x.subject === 'fil') ? 'fil' : 'en'; };
  P.subjName = function (k) { return ((P.state.settings.subjectNames || {})[k]) || P.SUBJECTS[k] || k; };
  P.subjNow = function () { return P.state.subj === 'fil' && P.hasFil() ? 'fil' : 'en'; };
  P.setSubj = function (k) { P.state.subj = k === 'fil' ? 'fil' : 'en'; try { localStorage.setItem('pearl_subj', P.state.subj); } catch (e) { } P.emit('subject'); };
  P.lvOf = function (st, subj) {
    if (!st) return '';
    if (st.subj) return st.subj === subj ? st.level : (subj === 'fil' ? (st.levelFil || '') : st.levelEn);
    return subj === 'fil' ? (st.levelFil || '') : st.level;
  };
  P.stuFor = function (st, subj) {
    if (!st || subj !== 'fil') return st;
    return Object.assign({}, st, { subj: 'fil', levelEn: st.level, level: st.levelFil || '', cycle: Number(st.cycleFil) || 0, cycleAt: st.cycleAtFil || '', pk: st.lrn + '#fil' });
  };
  var lensMemo = { src: null, out: null };
  P.studs = function () { // learners as seen in the current subject (teacher screens and reports)
    if (P.subjNow() !== 'fil') return P.state.students;
    if (lensMemo.src !== P.state.students) lensMemo = { src: P.state.students, out: P.state.students.map(function (s) { return P.stuFor(s, 'fil'); }) };
    return lensMemo.out;
  };
  P.subjChip = function (x) { var k = P.subjOf(x); return P.hasFil() ? '<span class="chip subj-' + k + '">' + (k === 'fil' ? 'FIL' : 'ENG') + '</span>' : ''; };
  P.gradesOk = function (x, grade) { var gr = (x && x.grades) || ['ALL']; return !grade || gr.indexOf('ALL') >= 0 || gr.indexOf(P.gradeOf(grade)) >= 0; };
  /* v1.8: the same test is mixed differently on each phone — a fixed order per learner, so it stays the same if they reopen it */
  P.seededRand = function (seed) {
    var h = 1779033703 ^ String(seed).length;
    for (var i = 0; i < String(seed).length; i++) { h = Math.imul(h ^ String(seed).charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    return function () { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  };
  P.shuffled = function (arr, rnd) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  P.audienceText = function (A) {
    var gr = (A.grades || ['ALL']).indexOf('ALL') >= 0 ? 'All grades' : (A.grades || []).map(function (g) { return g === 'K' ? 'Kinder' : 'Grade ' + g; }).join(', ');
    var lv = (A.levels || ['ALL']).indexOf('ALL') >= 0 ? 'all levels' : (A.levels || []).join(', ');
    return gr + ' · ' + lv;
  };
  P.skillName = function (k) { var x = P.SKILLS.find(function (s) { return s[0] === k; }); return x ? x[1] : 'Other'; };
  P.skillColor = function (k) { var x = P.SKILLS.find(function (s) { return s[0] === k; }); return x ? x[2] : '#8A7F88'; };

  P.state = { settings: Object.assign({}, P.DEFAULT_SETTINGS), students: [], lessons: [], assessments: [], users: [], stamps: {}, salt: '', session: null, online: navigator.onLine, pending: 0, syncing: false, lastSync: '' };
  try { P.state.subj = localStorage.getItem('pearl_subj') || 'en'; } catch (e) { } // v1.8: last subject viewed (English or Filipino)

  /* ---------------- helpers ---------------- */
  P.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  P.$ = function (sel, root) { return (root || document).querySelector(sel); };
  P.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  P.uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
  var DEV = null;
  P.deviceId = function () {
    if (DEV) return DEV;
    try { DEV = localStorage.getItem('pearl_device'); } catch (e) { }
    if (!DEV) { DEV = 'PH-' + (Date.now().toString(36) + Math.random().toString(36).slice(2, 7)).toUpperCase(); try { localStorage.setItem('pearl_device', DEV); } catch (e) { } }
    return DEV;
  };
  P.restoreDevice = function () { // keep the same phone ID even if only one storage was cleared
    return P.kvGet('device').then(function (saved) {
      var cur = null; try { cur = localStorage.getItem('pearl_device'); } catch (e) { }
      if (saved && !cur) { DEV = saved; try { localStorage.setItem('pearl_device', saved); } catch (e) { } }
      else if (!saved) P.kvSet('device', P.deviceId());
    });
  };
  P.deviceInfo = function () {
    var ua = navigator.userAgent, os = /Android\s([\d.]+)/.exec(ua), m = /;\s?([^;)]+)\sBuild/.exec(ua);
    var b = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : 'Browser';
    return (m ? m[1].trim() + ' · ' : '') + (os ? 'Android ' + os[1] : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : 'Other') + ' · ' + b;
  };
  P.shortDev = function (d) { return d ? String(d).slice(-5) : '—'; };

  /* security / activity log (kept on the phone, uploaded when online) */
  P.logEvent = function (event, detail, who) {
    var s = who || P.state.session || {};
    var e = { at: new Date().toISOString(), lrn: s.lrn || '', pinHash: s.pinHash || '', device: P.deviceId(), event: event, detail: detail || '', info: P.deviceInfo() };
    return P.kvGet('events').then(function (list) { list = list || []; list.push(e); if (list.length > 400) list = list.slice(-400); return P.kvSet('events', list); });
  };
  P.flushEvents = function () {
    return P.kvGet('events').then(function (list) {
      if (!list || !list.length) return;
      return P.api('logEvents', { events: list }).then(function () { return P.kvGet('events').then(function (now) { return P.kvSet('events', (now || []).slice(list.length)); }); });
    });
  };
  P.fmtDate = function (iso, withTime) {
    if (!iso) return '—'; var d = new Date(iso); if (isNaN(d)) return String(iso);
    var o = { month: 'short', day: 'numeric', year: 'numeric' }; if (withTime) { o.hour = 'numeric'; o.minute = '2-digit'; }
    return d.toLocaleString('en-PH', o);
  };
  P.fmtTime = function (iso) { if (!iso) return '—'; var d = new Date(iso); return isNaN(d) ? iso : d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit', second: '2-digit' }); };
  P.dayKey = function (iso) { var d = iso ? new Date(iso) : new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  P.mmss = function (s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
  P.pct = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
  P.words = function (t) { return (String(t || '').trim().match(/[A-Za-z0-9'’-]+/g) || []).length; };
  P.name = function (s) { return s ? (s.last + ', ' + s.first + (s.middle ? ' ' + String(s.middle).charAt(0) + '.' : '')) : ''; };
  P.cap = function (s) { return String(s || '').toLowerCase().replace(/(^|[\s-])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); };
  P.short = function (s) { return s ? s.first + ' ' + String(s.last || '').charAt(0) + '.' : ''; };
  P.alias = function (lv) { var a = (P.state.settings.levelAlias || {})[lv]; return a ? lv + ' (' + a + ')' : lv; };
  P.lvChip = function (lv) { return '<span class="chip ' + P.esc(lv) + '">' + P.esc(lv || '—') + '</span>'; };
  P.sum = function (a) { return a.reduce(function (x, y) { return x + (Number(y) || 0); }, 0); };
  P.avg = function (a) { return a.length ? P.sum(a) / a.length : 0; };
  P.groupBy = function (arr, fn) { var m = {}; arr.forEach(function (x) { var k = fn(x); (m[k] = m[k] || []).push(x); }); return m; };
  P.sortBy = function (arr, fn) { return arr.slice().sort(function (a, b) { var x = fn(a), y = fn(b); return x < y ? -1 : x > y ? 1 : 0; }); };
  P.sections = function () { var m = {}; P.state.students.forEach(function (s) { if (s.section) m[s.section] = 1; }); return Object.keys(m).sort(); };
  P.logo = function () { return P.state.settings.programLogo || 'icons/pearl-logo.png'; };
  P.loadScript = function (src) { if ((src === 'gas-shim.js' && window.Utilities) || (src === 'demo-server.js' && window.handle_)) return Promise.resolve(); return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Could not load ' + src)); }; document.head.appendChild(s); }); };

  P.sha = function (text) {
    if (window.crypto && crypto.subtle && window.isSecureContext !== false) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (b) {
        return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      });
    }
    return (window.Utilities ? Promise.resolve() : P.loadScript('gas-shim.js')).then(function () {
      return Utilities.computeDigest(0, text).map(function (x) { return ('0' + (x < 0 ? x + 256 : x).toString(16)).slice(-2); }).join('');
    });
  };
  P.pinHash = function (lrn, pin) { return P.sha(P.state.salt + '|' + String(lrn) + '|' + String(pin)); };
  P.passHash = function (user, pass) { return P.sha(P.state.salt + '|' + String(user).trim().toLowerCase() + '|' + String(pass)); };
  P.blobToB64 = function (blob) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1] || ''); }; r.onerror = rej; r.readAsDataURL(blob); }); };
  P.b64ToBlob = function (b64, mime) { var bin = atob(b64), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: mime || 'audio/webm' }); };


  /* ---------------- icons (inline SVG, work offline) ---------------- */
  var IC = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM9 11h6M9 15h4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    tick: '<path d="m5 12 5 5 9-10"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2 .6 3.5 2.3 3.5 5.5"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7"/>',
    printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    logout: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M14 9l2 2"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>',
    trending: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    upload: '<path d="M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8"/><path d="M12 12v8M9 15l3-3 3 3"/>',
    offline: '<path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 4-2.4M19 12.5a10 10 0 0 0-2.5-1.8M2 8.5a15 15 0 0 1 4-2.4M22 8.5A15 15 0 0 0 11 5"/><circle cx="12" cy="20" r="1"/>',
    cap: '<path d="M2 9 12 4l10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/>',
    board: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 21h8M7 9h6M7 12h9"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    flame: '<path d="M12 21c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8 0 4 3 7 7 7z"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
    pearl: '<circle cx="12" cy="12" r="8"/><path d="M8.5 10a4 4 0 0 1 3.5-3"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    words: '<path d="M4 6h10M4 12h16M4 18h7"/>',
    read: '<path d="M2 5c3-1 7-1 10 1 3-2 7-2 10-1v14c-3-1-7-1-10 1-3-2-7-2-10-1z"/><path d="M12 6v14"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a3 3 0 0 1 0 6M18.5 6.5a7 7 0 0 1 0 11"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    send: '<path d="M21 3 3 10.5l7 2.5 2.5 7z"/><path d="m10 13 4.5-4.5"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'
  };
  P.icon = function (name, size, extra) {
    var s = size || 20;
    return '<svg class="ic ' + (extra || '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[name] || IC.star) + '</svg>';
  };

  /* ---------------- UI helpers ---------------- */
  P.toast = function (msg, type, ms) {
    var el = document.createElement('div'); el.className = 'toast ' + (type || ''); el.textContent = msg;
    P.$('#toast-root').appendChild(el); setTimeout(function () { el.remove(); }, ms || 3200);
  };
  P.modal = function (title, body, opts) {
    opts = opts || {};
    var bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = '<div class="modal ' + (opts.wide ? 'wide' : '') + '"><div class="mh"><h3>' + title + '</h3><button class="icon-btn" data-x aria-label="Close">' + P.icon('close', 20) + '</button></div><div class="mb">' + body + '</div>' + (opts.foot ? '<div class="mf">' + opts.foot + '</div>' : '') + '</div>';
    P.$('#modal-root').appendChild(bg);
    var close = function () { bg.remove(); if (opts.onClose) opts.onClose(); };
    bg.addEventListener('click', function (e) { if (e.target === bg && !opts.sticky) close(); if (e.target.closest('[data-x]')) close(); });
    bg.close = close;
    return bg;
  };
  P.confirm = function (msg, okText, danger) {
    return new Promise(function (res) {
      var m = P.modal('Please confirm', '<p>' + msg + '</p>', { foot: '<button class="btn ghost sm" data-no>Cancel</button><button class="btn sm ' + (danger ? 'bad' : '') + '" data-yes>' + (okText || 'Yes') + '</button>', onClose: function () { res(false); } });
      m.querySelector('[data-no]').onclick = function () { m.close(); };
      m.querySelector('[data-yes]').onclick = function () { m.remove(); res(true); };
    });
  };
  P.busy = function (btn, on, text) {
    if (!btn) return; if (on) { btn._t = btn.innerHTML; btn.disabled = true; btn.innerHTML = (text || 'Please wait') + '…'; } else { btn.disabled = false; if (btn._t) btn.innerHTML = btn._t; }
  };
  P.confetti = function (n) {
    var box = document.createElement('div'); box.className = 'confetti';
    var cols = ['#B0306F', '#F59E5B', '#E8B04B', '#1E9A5A', '#0F5E7A', '#F5B9D3'];
    for (var i = 0; i < (n || 90); i++) { var c = document.createElement('i'); c.style.left = Math.random() * 100 + '%'; c.style.background = cols[i % cols.length]; c.style.animationDuration = (1.6 + Math.random() * 1.8) + 's'; c.style.animationDelay = Math.random() * .5 + 's'; box.appendChild(c); }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 4200);
  };
  P.speak = function (text, onEnd, rate) {
    if (!('speechSynthesis' in window)) { P.toast('Read-aloud voice is not available on this device.'); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = rate || 0.9;
    var v = speechSynthesis.getVoices().filter(function (v) { return /^en/i.test(v.lang); }); if (v.length) u.voice = v.find(function (x) { return /US|GB|PH/.test(x.lang); }) || v[0];
    if (onEnd) u.onend = onEnd;
    speechSynthesis.speak(u); return u;
  };

  /* ---------------- IndexedDB ---------------- */
  var dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var r = indexedDB.open('pearl-app', 1);
      r.onupgradeneeded = function () { var d = r.result; d.createObjectStore('kv'); d.createObjectStore('outbox', { keyPath: 'id' }); d.createObjectStore('blobs'); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  function tx(store, mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(store, mode), s = t.objectStore(store), out; var r = fn(s);
        if (r) r.onsuccess = function () { out = r.result; };
        t.oncomplete = function () { res(out); }; t.onerror = function () { rej(t.error); }; t.onabort = function () { rej(t.error || new Error('Storage aborted (device storage may be full)')); };
      });
    });
  }
  P.kvGet = function (k) { return tx('kv', 'readonly', function (s) { return s.get(k); }); };
  P.kvSet = function (k, v) { return tx('kv', 'readwrite', function (s) { return s.put(v, k); }); };
  P.kvDel = function (k) { return tx('kv', 'readwrite', function (s) { return s.delete(k); }); };
  P.blobGet = function (k) { return tx('blobs', 'readonly', function (s) { return s.get(k); }); };
  P.blobSet = function (k, v) { return tx('blobs', 'readwrite', function (s) { return s.put(v, k); }); };
  P.blobDel = function (k) { return tx('blobs', 'readwrite', function (s) { return s.delete(k); }); };
  P.outboxAll = function () { return tx('outbox', 'readonly', function (s) { return s.getAll(); }).then(function (a) { return a || []; }); };
  P.outboxPut = function (item) { return tx('outbox', 'readwrite', function (s) { return s.put(item); }); };
  P.outboxDel = function (id) { return tx('outbox', 'readwrite', function (s) { return s.delete(id); }); };

  /* ---------------- connection / API ---------------- */
  P.apiUrl = function () { return localStorage.getItem('pearl_api') || (window.PEARL_CONFIG && PEARL_CONFIG.apiUrl) || ''; };
  P.isDemo = function () { return P.apiUrl() === 'demo'; };

  P.api = function (action, data, timeoutMs) {
    var req = Object.assign({ action: action }, data || {});
    if (P.state.session && P.state.session.token && !req.token) req.token = P.state.session.token;
    if (P.state.viewSy && req.token && req.sy === undefined && ['login', 'info', 'pull', 'closeYear'].indexOf(action) < 0) req.sy = P.state.viewSy;
    if (req.sy === null) delete req.sy;
    if (P.isDemo()) return P.Demo.call(req);
    var url = P.apiUrl();
    if (!url) return Promise.reject(new Error('Not connected to a PEARL database yet.'));
    var ctl = window.AbortController ? new AbortController() : null;
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, timeoutMs || 90000);
    return fetch(url, { method: 'POST', body: JSON.stringify(req), signal: ctl ? ctl.signal : undefined, redirect: 'follow' })
      .then(function (r) { clearTimeout(to); if (!r.ok) throw new Error('Server error ' + r.status); return r.json(); })
      .then(function (j) {
        if (j && j.auth === false && P.state.session && P.state.session.role === 'teacher') { P.toast('Session expired. Please log in again.', 'bad'); }
        if (!j.ok) { var e = new Error(j.error || 'Request failed'); e.server = true; throw e; }
        return j;
      }, function (err) { clearTimeout(to); if (err.server) throw err; var e = new Error(err.name === 'AbortError' ? 'The connection timed out.' : (navigator.onLine ? 'Cannot reach the PEARL database. Open your Web App link in a browser: it must show {"ok":true…}. In Apps Script, check Deploy → Manage deployments → Who has access: Anyone, then deploy a New version.' : 'No internet connection.')); e.network = true; e.db = navigator.onLine; throw e; });
  };

  /* ---------------- data cache ---------------- */
  P.loadCache = function () {
    return Promise.all(['settings', 'students', 'lessons', 'assessments', 'users', 'stamps', 'salt', 'session', 'lastSync', 'clockOffset'].map(function (k) { return P.kvGet(k); }))
      .then(function (v) {
        var s = P.state; s.clockOffset = Number(v[9]) || 0;
        if (v[0]) s.settings = Object.assign({}, P.DEFAULT_SETTINGS, v[0]);
        s.students = v[1] || []; s.lessons = v[2] || []; s.assessments = v[3] || []; s.users = v[4] || [];
        s.stamps = v[5] || {}; s.salt = v[6] || ''; s.session = v[7] || null; s.lastSync = v[8] || '';
        return P.refreshPending();
      });
  };
  P.saveSession = function (sess) { P.state.session = sess; return sess ? P.kvSet('session', sess) : P.kvDel('session'); };

  P.applyPull = function (res) {
    var s = P.state, jobs = [];
    if (res.salt) { s.salt = res.salt; jobs.push(P.kvSet('salt', res.salt)); }
    if (res.settings) { s.settings = Object.assign({}, P.DEFAULT_SETTINGS, res.settings); jobs.push(P.kvSet('settings', res.settings)); }
    if (res.students) { s.students = res.students; jobs.push(P.kvSet('students', res.students)); }
    if (res.lessons) { s.lessons = res.lessons; jobs.push(P.kvSet('lessons', res.lessons)); }
    if (res.assessments) { s.assessments = res.assessments; jobs.push(P.kvSet('assessments', res.assessments)); }
    if (res.users) { s.users = res.users; jobs.push(P.kvSet('users', res.users)); }
    if (res.stamps) {
      // only remember stamps for collections we actually received (users only for admins)
      var st = Object.assign({}, s.stamps);
      ['settings', 'students', 'lessons', 'assessments', 'users'].forEach(function (k) { if (res[k] !== undefined || st[k] === res.stamps[k]) st[k] = res.stamps[k]; });
      st.messages = res.stamps.messages;
      s.stamps = st; jobs.push(P.kvSet('stamps', st));
      if (P.Msg && res.stamps.messages) setTimeout(function () { P.Msg.onStamp(res.stamps.messages); }, 50); // v1.7: new messages
    }
    s.lastSync = new Date().toISOString(); jobs.push(P.kvSet('lastSync', s.lastSync));
    if (res.now) { var off = new Date(res.now).getTime() - Date.now(); s.clockOffset = Math.abs(off) > 120000 ? off : 0; jobs.push(P.kvSet('clockOffset', s.clockOffset)); }
    return Promise.all(jobs);
  };

  P.pull = function (force) {
    return P.api('pull', { have: force ? {} : P.state.stamps }).then(function (res) { return P.applyPull(res).then(function () { return res; }); });
  };

  /* ---------------- outbox (offline queue) ---------------- */
  P.forThisDb = function (it) { return it.api ? it.api === P.apiUrl() : !P.isDemo(); }; // v1.7.1
  P.refreshPending = function () { return P.outboxAll().then(function (a) { P.state.pending = a.filter(P.forThisDb).length; P.emit('sync'); return a; }); };
  P.queue = function (kind, payload, blobs) {
    var item = { id: payload.rec.id, kind: kind, payload: payload, blobs: blobs || [], createdAt: new Date().toISOString(), tries: 0, api: P.apiUrl() };
    return P.outboxPut(item).then(P.refreshPending).then(function () { P.syncSoon(300); return item; });
  };

  var flushing = null;
  P.flush = function () {
    if (flushing) return flushing;
    flushing = P.outboxAll().then(function (items) {
      items = items.filter(P.forThisDb); // work saved for another database waits until the app is connected to it again
      items.sort(function (a, b) { return a.createdAt < b.createdAt ? -1 : 1; });
      var done = 0, failed = 0, lastErr = null;
      return items.reduce(function (pr, it) {
        return pr.then(function () {
          if (lastErr && lastErr.network) return; // stop trying when offline
          var p = Object.assign({}, it.payload);
          return Promise.all((it.blobs || []).map(function (b) { return P.blobGet(b.key).then(function (blob) { return blob ? P.blobToB64(blob).then(function (b64) { return { itemId: b.itemId, b64: b64, mime: blob.type || b.mime }; }) : null; }); }))
            .then(function (arr) {
              arr = arr.filter(Boolean);
              if (it.kind === 'daily') { if (arr[0]) p.audio = { b64: arr[0].b64, mime: arr[0].mime }; return P.api('submitDaily', p, 180000); }
              if (it.kind === 'survey') return P.api('submitSurvey', p); // v1.8
              p.audios = arr; return P.api('submitResult', p, 180000);
            })
            .then(function (res) {
              done++;
              return P.markSynced(it, res.syncedAt || new Date().toISOString()).then(function () { return P.outboxDel(it.id); });
            }, function (err) {
              failed++; lastErr = err; it.tries = (it.tries || 0) + 1; it.lastError = err.message; it.lastTry = new Date().toISOString();
              return P.outboxPut(it);
            });
        });
      }, Promise.resolve()).then(function () { return { done: done, failed: failed, error: lastErr }; });
    }).then(function (r) { flushing = null; return P.refreshPending().then(function () { return r; }); }, function (e) { flushing = null; throw e; });
    return flushing;
  };
  P.markSynced = function (it, at) {
    var lrn = it.payload.pk || it.payload.lrn; // v1.8: Filipino progress is kept under "lrn#fil"
    return P.getProgress(lrn).then(function (pg) {
      var r = it.payload.rec;
      if (it.kind === 'daily' && pg.lessons[r.lessonId]) pg.lessons[r.lessonId].syncedAt = at;
      if (it.kind === 'result' && pg.results[r.assessmentId]) pg.results[r.assessmentId].syncedAt = at;
      return P.setProgress(lrn, pg);
    });
  };

  var syncT = null, backoff = 5000;
  P.syncSoon = function (ms) { clearTimeout(syncT); syncT = setTimeout(function () { P.sync({ silent: true }); }, ms || 1000); };
  P.sync = function (opt) {
    opt = opt || {};
    if (P.state.syncing) return Promise.resolve();
    if (!P.apiUrl()) return Promise.resolve();
    P.state.syncing = true; P.emit('sync');
    var out = {};
    return P.flush().then(function (r) {
      out.flush = r;
      if (r.error && r.error.network) throw r.error;
      return P.flushEvents().catch(function () { }).then(function () { return P.checkBind(); }).then(function () {
        if (P.state.viewSy) return; // viewing a past school year: keep its data on screen
        return P.pull(opt.force).catch(function (e) { if (e.network) throw e; out.pullError = e; });
      });
    }).then(function () {
      P.state.online = true; P.state.dbDown = false; backoff = 5000;
      if (!opt.silent) {
        if (out.flush.failed) P.toast(out.flush.failed + ' item(s) could not upload yet: ' + (out.flush.error && out.flush.error.message), 'bad', 5000);
        else P.toast('All data is synced ✓', 'ok');
      }
      if (out.flush.done) P.emit('uploaded', out.flush);
    }).catch(function (e) {
      if (e.network) { P.state.online = false; P.state.dbDown = !!e.db; }
      if (!opt.silent) P.toast(e.message + (P.state.pending ? ' Your work is saved on this device and will upload later.' : ''), 'bad', 5000);
      backoff = Math.min(backoff * 2, 5 * 60000);
    }).then(function () {
      P.state.syncing = false; P.emit('sync');
      if (P.state.pending) P.syncSoon(backoff + Math.random() * 4000); // jitter spreads 400 devices
    });
  };
  window.addEventListener('online', function () { P.state.online = true; P.emit('sync'); P.syncSoon(1500 + Math.random() * 5000); });
  window.addEventListener('offline', function () { P.state.online = false; P.emit('sync'); });

  /* a learner who logged in offline on a new phone is registered (or rejected) at the next sync */
  P.checkBind = function () {
    var s = P.state.session;
    if (!s || s.role !== 'student' || s.bound) return Promise.resolve();
    return P.api('bindDevice', { lrn: s.lrn, pinHash: s.pinHash, device: P.deviceId(), info: P.deviceInfo() }).then(function () {
      s.bound = true; return P.saveSession(s);
    }, function (e) {
      if (e.network) return;
      if (/another phone|already registered/i.test(e.message)) { P.saveSession(null).then(function () { P.go('home', {}, true); P.modal('Account locked to another phone', '<p>' + P.esc(e.message) + '</p>'); }); }
    });
  };

  /* ---------------- tiny event bus ---------------- */
  var ev = {};
  P.on = function (n, fn) { (ev[n] = ev[n] || []).push(fn); return function () { ev[n] = (ev[n] || []).filter(function (f) { return f !== fn; }); }; };
  P.emit = function (n, d) { (ev[n] || []).forEach(function (f) { try { f(d); } catch (e) { console.error(e); } }); };

  P.syncChip = function () {
    var s = P.state, cls = 'ok', txt = P.icon('check', 15) + 'Synced';
    if (P.isDemo()) { cls = 'pend'; txt = P.icon('star', 15) + 'Demo'; }
    if (s.syncing) { cls = 'pend'; txt = P.icon('refresh', 15, 'spin') + 'Syncing'; }
    else if (s.pending) { cls = 'pend'; txt = P.icon('upload', 15) + s.pending + ' to upload'; }
    else if (!s.online && s.dbDown) { cls = 'off'; txt = P.icon('alert', 15) + 'Database not reachable'; }
    else if (!s.online) { cls = 'off'; txt = P.icon('offline', 15) + 'Offline'; }
    return '<button class="sync ' + cls + '" data-sync title="Last sync: ' + P.esc(P.fmtDate(s.lastSync, true)) + '">' + txt + '</button>';
  };
  P.on('sync', function () { P.$$('[data-sync]').forEach(function (b) { b.outerHTML = P.syncChip(); }); });
  document.addEventListener('click', function (e) { if (e.target.closest('[data-sync]')) { if (P.isDemo() && P.exitDemo) return P.exitDemo(); P.sync({ force: false }); } });

  /* ---------------- student progress (local) ---------------- */
  P.pgKey = function (lrn) { var y = P.state.settings.syId; return 'progress:' + (y ? y + ':' : '') + lrn; }; // progress is kept per school year
  P.getProgress = function (lrn) { return P.kvGet(P.pgKey(lrn)).then(function (p) { p = p || {}; p.lessons = p.lessons || {}; p.results = p.results || {}; p.drafts = p.drafts || {}; p.badges = p.badges || {}; return p; }); };
  P.setProgress = function (lrn, p) { return P.kvSet(P.pgKey(lrn), p); };

  /* ---------------- checking assignments (same rules as pickCheckers_ in Code.gs) ---------------- */
  P.sectionTeachers = function (section) {
    var k = String(section || '').trim().toLowerCase();
    return (P.state.users || []).filter(function (u) {
      if (u.active === false) return false;
      var secs = String(u.sections || '').split(',').map(function (x) { return x.trim().toLowerCase(); });
      return secs.indexOf('all') < 0 && secs.indexOf(k) >= 0;
    }).map(function (u) { return u.username; }).sort();
  };
  P.pickCheckers = function (cfg, tlist, learner, level, day) {
    if (!tlist || tlist.length < 2 || !cfg || !cfg.mode || cfg.mode === 'shared') return tlist || [];
    var map = cfg.map || {}, out = [];
    if (cfg.mode === 'level') out = tlist.filter(function (u) { return (map[u] || []).indexOf(level) >= 0; });
    else if (cfg.mode === 'name') {
      var ch = String(learner && learner.last || '').trim().charAt(0).toUpperCase();
      out = tlist.filter(function (u) { var rg = String(map[u] || '').toUpperCase().replace(/[^A-Z-]/g, '').split('-'); return rg[0] && ch >= rg[0] && ch <= (rg[1] || rg[0]); });
    } else if (cfg.mode === 'day') {
      if (!day) return tlist;
      var order = (cfg.order || []).filter(function (u) { return tlist.indexOf(u) >= 0; });
      tlist.forEach(function (u) { if (order.indexOf(u) < 0) order.push(u); });
      out = [order[(Number(day) - 1) % order.length]];
  } else if (cfg.mode === 'equal') { // v1.8: learners divided equally (saved list); a learner added later goes to a teacher picked from the LRN
      var asg = cfg.lrns || {}, u0 = learner && asg[String(learner.lrn)];
      if (u0 && tlist.indexOf(u0) >= 0) out = [u0];
      else if (learner) { var hs = 0, ls = String(learner.lrn); for (var q = 0; q < ls.length; q++) hs = (hs * 31 + ls.charCodeAt(q)) % 9973; out = [tlist.slice().sort()[hs % tlist.length]]; }
    }
    return out.length ? out : tlist;
  };
  P.assignees = function (learner, level, day) {
    if (!learner) return [];
    var k = String(learner.section || '').trim().toLowerCase();
    return P.pickCheckers((P.state.settings.checkSplit || {})[k], P.sectionTeachers(learner.section), learner, level || learner.level, day);
  };
  P.userName = function (u) { var x = (P.state.users || []).find(function (y) { return y.username === u; }); return x ? x.name : u; };

  /* ---------------- lessons ---------------- */
  P.lessonsFor = function (level, subj, grade) { subj = subj || P.subjNow(); return P.sortBy(P.state.lessons.filter(function (l) { return l.level === level && (l.kind || 'daily') === 'daily' && P.subjOf(l) === subj && P.gradesOk(l, grade); }), function (l) { return Number(l.day) || 0; }); };
  P.extrasFor = function (level, subj, grade) { subj = subj || P.subjNow(); return P.state.lessons.filter(function (l) { return l.kind === 'extra' && (l.level === level || l.level === 'ALL') && P.subjOf(l) === subj && P.gradesOk(l, grade); }); };
  P.lessonById = function (id) { return P.state.lessons.find(function (l) { return l.id === id; }); };

  /* ---------------- scoring helpers for teachers ---------------- */
  P.assessmentItems = function (A) { var out = []; (A.sections || []).forEach(function (s, si) { (s.items || []).forEach(function (it) { out.push(Object.assign({ section: si }, it)); }); }); return out; };
  /* v1.8.2: a releveling exam's from/to levels, even if the exam was saved without them (the default choice was never saved) */
  P.relevelFrom = function (A) {
    if (!A) return ''; if (A.fromLevel && P.LEVELS.indexOf(A.fromLevel) >= 0) return A.fromLevel;
    var lv = (A.levels || []).filter(function (l) { return P.LEVELS.indexOf(l) >= 0; });
    if (lv.length === 1) return lv[0];
    var t = P.LEVELS.indexOf(A.toLevel); if (t > 0) return P.LEVELS[t - 1];
    var m = String(A.title || '').match(new RegExp(P.LEVELS.join('|'), 'i')); if (m) return P.LEVELS.find(function (l) { return l.toLowerCase() === m[0].toLowerCase(); });
    return P.LEVELS[0];
  };
  P.relevelTo = function (A) {
    if (!A) return ''; if (A.toLevel && P.LEVELS.indexOf(A.toLevel) >= 0) return A.toLevel;
    var f = P.LEVELS.indexOf(P.relevelFrom(A)); return P.LEVELS[Math.min(P.LEVELS.length - 1, f + 1)];
  };
  P.resultPct = function (r, A) {
    if (/score-only/.test(r.flags || '')) { var t0 = Number(r.autoTotal) || 0, s0 = Number(r.autoScore) || 0; return { score: s0, total: t0, pct: t0 ? Math.round(s0 / t0 * 100) : 0, pendingManual: false, scoreOnly: true }; } // v1.8.1
    var items = A ? P.assessmentItems(A) : [];
    var total = items.length ? P.sum(items.map(function (i) { return Number(i.pts) || 1; })) : (Number(r.autoTotal) + Number(r.manualPending || 0));
    var manual = r.grade ? P.sum(Object.keys(r.grade.scores || {}).map(function (k) { return r.grade.scores[k]; })) : 0;
    var score = Number(r.autoScore || 0) + manual;
    return { score: score, total: total, pct: total ? Math.round(score / total * 100) : 0, pendingManual: Number(r.manualPending || 0) > 0 && !r.grade };
  };

  /* ---------------- v1.6: time, opening schedule, test windows ---------------- */
  P.now = function () { return new Date(Date.now() + (Number(P.state.clockOffset) || 0)); }; // corrected by the server clock at each sync
  P.ymd = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  P.hm = function (d) { return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); };
  P.schedDays = function (sc, total) {
    var out = [], days = sc.days && sc.days.length ? sc.days.map(Number) : [1, 2, 3, 4, 5], skip = {};
    (sc.skip || []).forEach(function (x) { skip[String(x.date || x)] = 1; });
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(sc.start || ''));
    if (!m) return out;
    var t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    for (var i = 0; i < 800 && out.length < total; i++, t += 864e5) { var d = new Date(t), key = d.toISOString().slice(0, 10); if (days.indexOf(d.getUTCDay()) >= 0 && !skip[key]) out.push(key); }
    return out;
  };
  P.isAuto = function () { var sc = P.state.settings.schedule || {}; return sc.mode === 'auto' && !!sc.start; };
  P.releasedDay = function (when) {
    var st = P.state.settings, total = Number(st.totalDays) || 40, sc = st.schedule || {};
    if (sc.mode !== 'auto') return Math.min(total, Number(st.releasedDay) || total);
    var d = when || P.now(), today = P.ymd(d), hm = P.hm(d), open = sc.time || '07:30';
    return P.schedDays(sc, total).filter(function (k) { return k < today || (k === today && hm >= open); }).length;
  };
  /* when does lesson Day n open? (automatic schedule only) */
  P.dayOpensAt = function (n) {
    var st = P.state.settings, sc = st.schedule || {};
    if (sc.mode !== 'auto') return null;
    var k = P.schedDays(sc, Number(st.totalDays) || 40)[Number(n) - 1];
    if (!k) return null;
    var t = (sc.time || '07:30').split(':'), p = k.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2], +t[0], +t[1]);
  };
  P.fmtWhen = function (d) {
    if (!d) return '';
    var now = P.now(), tom = new Date(now); tom.setDate(tom.getDate() + 1);
    var day = P.ymd(d) === P.ymd(now) ? 'today' : P.ymd(d) === P.ymd(tom) ? 'tomorrow' : d.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' });
    return day + ' at ' + d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
  };
  P.localToIso = function (v) { if (!v) return ''; var d = new Date(v); return isNaN(d) ? '' : d.toISOString(); }; // 'YYYY-MM-DDTHH:mm' typed on the teacher's device
  /* 'off' (not open to learners) · 'soon' (opens later) · 'ended' (closing time passed) · 'open' */
  /* v1.6.5: a test may open and close at a different time for each class section.
     A section with no time of its own uses the test's main opening/closing time. */
  P.testWin = function (A, st) {
    var g = P.retestGrant(A, st); // v1.7: a retest the teacher allowed, with its own deadline
    if (g && g.until) return { opensIso: g.at || '', closesIso: g.until, own: true, retest: true };
    var w = st && A && A.secWin && A.secWin[st.section];
    if (w && (w.opensIso || w.closesIso)) return { opensIso: w.opensIso || '', closesIso: w.closesIso || '', own: true };
    return { opensIso: (A && A.opensIso) || '', closesIso: (A && A.closesIso) || '', own: false };
  };
  P.retestGrant = function (A, st) { return (A && st && st.retest && st.retest[A.id]) || null; };
  P.testState = function (A, when, st) {
    var g = P.retestGrant(A, st);
    if (!A || (!A.open && !(g && g.until))) return 'off';
    var t = (when || P.now()).toISOString(), w = P.testWin(A, st);
    if (w.opensIso && t < w.opensIso) return 'soon';
    if (w.closesIso && t > w.closesIso) return 'ended';
    return 'open';
  };
  P.secWinCount = function (A) { return Object.keys((A && A.secWin) || {}).filter(function (k) { var w = A.secWin[k]; return w && (w.opensIso || w.closesIso); }).length; };

  /* ---------------- v1.6: skills, scoring & interpretation ---------------- */
  P.interpCfg = function () { var c = P.state.settings.interp; return c && c.mode === 'custom' && c.bands && c.bands.length ? c : P.PEARL_INTERP; };
  P.interp = function (pct) {
    var bands = P.interpCfg().bands.slice().sort(function (a, b) { return a.min - b.min; }), out = bands[0];
    bands.forEach(function (b) { if (Math.round(pct) >= Number(b.min)) out = b; });
    var i = bands.indexOf(out), next = bands[i + 1];
    return Object.assign({ max: next ? Number(next.min) - 1 : 100, idx: i, of: bands.length }, out);
  };
  P.guessSkill = function (title) {
    var t = String(title || '').toLowerCase();
    if ([/literal/, /inferential|inference/, /knowledge construction|critical|evaluative/].filter(function (r) { return r.test(t); }).length > 1) return 'rc';
    if (/vocab|word meaning|context clue/.test(t)) return 'vocab';
    if (/literal|noting details/.test(t)) return 'literal';
    if (/inferential|inference/.test(t)) return 'inferential';
    if (/knowledge construction|critical|evaluative|applied|creative|application/.test(t)) return 'kc';
    if (/comprehension|reading/.test(t) && !/fluency|oral/.test(t)) return 'rc';
    return '';
  };
  P.itemSkill = function (it, sec) {
    if (it.skill) return it.skill === 'none' ? '' : it.skill;
    if (sec && sec.skill) return sec.skill === 'none' ? '' : sec.skill;
    return sec ? P.guessSkill(sec.title) : '';
  };
  P.lessonQSkill = function (L, i) { var q = (L.questions || [])[i] || {}; return q.skill || (P.state.settings.skillMap || P.DEFAULT_SETTINGS.skillMap)[i] || 'rc'; };
  P.isCompSkill = function (k) { return k === 'literal' || k === 'inferential' || k === 'kc' || k === 'rc'; };
  /* items counted for the Percentage Score of a test (all items, or chosen parts) */
  P.scoreItems = function (A) {
    var pick = A.scoreSecs && A.scoreSecs.length ? A.scoreSecs.map(Number) : null;
    return P.assessmentItems(A).filter(function (it) { return !pick || pick.indexOf(it.section) >= 0; });
  };
  /* DepEd descriptive mastery levels (from MPS) */
  P.masteryLevel = function (p) {
    return p >= 96 ? 'Mastered' : p >= 86 ? 'Closely approximating mastery' : p >= 66 ? 'Moving towards mastery' : p >= 35 ? 'Average' : p >= 15 ? 'Low' : p >= 5 ? 'Very low' : 'Absolutely no mastery';
  };

  /* Item analysis + skills engine. rows = testAnalysis rows for ONE test (A). */
  P.Analysis = {
    itemScore: function (row, it) {
      var pts = Number(it.pts) || 1;
      if (row.manual && row.manual[it.id] != null) return Math.min(pts, Number(row.manual[it.id]) || 0);
      var autoType = it.type === 'mcq' || it.type === 'spelling' || (it.type === 'short' && it.accept);
      if (autoType) return Math.min(pts, Number((row.auto || {})[it.id]) || 0);
      return null; // written/oral item not yet checked
    },
    learner: function (row, A) { // per-learner totals, percentage score and skills
      if (row.scoreOnly) { var so = row.scoreOnly, sp = so.total ? Math.round(so.score / so.total * 100) : 0; return { score: Number(so.score) || 0, total: Number(so.total) || 0, pct: sp, pending: 0, skills: {}, interp: P.interp(sp), scoreOnly: true }; } // v1.8.1
      var self = this, items = P.assessmentItems(A), secs = A.sections || [], cnt = {}, sk = {};
      P.scoreItems(A).forEach(function (it) { cnt[it.id] = 1; });
      var score = 0, total = 0, pend = 0;
      items.forEach(function (it) {
        var pts = Number(it.pts) || 1, v = self.itemScore(row, it), k = P.itemSkill(it, secs[it.section]);
        if (v == null) { if (cnt[it.id]) pend++; return; }
        if (cnt[it.id]) { score += v; total += pts; }
        if (k) { sk[k] = sk[k] || { e: 0, t: 0 }; sk[k].e += v; sk[k].t += pts; }
      });
      var comp = ['literal', 'inferential', 'kc', 'rc'].reduce(function (a, k) { if (sk[k]) { a.e += sk[k].e; a.t += sk[k].t; } return a; }, { e: 0, t: 0 });
      if (comp.t) sk.comp = comp;
      var pct = total ? Math.round(score / total * 100) : 0;
      return { score: score, total: total, pct: pct, pending: pend, skills: sk, interp: P.interp(pct) };
    },
    items: function (A, rows) {
      rows = rows.filter(function (r) { return !r.scoreOnly; }); // score-only paper results have no item answers
      var self = this, items = P.assessmentItems(A), secs = A.sections || [];
      var scored = rows.map(function (r) { var L = self.learner(r, A); return { r: r, total: L.score }; }).sort(function (a, b) { return b.total - a.total; });
      var n = scored.length, g = Math.max(1, Math.round(n * 0.27)), up = scored.slice(0, g), lo = scored.slice(Math.max(0, n - g));
      var prop = function (list, it) { var v = list.map(function (o) { var x = self.itemScore(o.r, it); return x == null ? null : x / (Number(it.pts) || 1); }).filter(function (x) { return x != null; }); return v.length ? P.avg(v) : null; };
      return items.map(function (it, i) {
        var p = prop(scored, it), pu = prop(up, it), pl = prop(lo, it), D = pu != null && pl != null && n >= 2 ? pu - pl : null;
        var o = { no: i + 1, it: it, skill: P.itemSkill(it, secs[it.section]), section: (secs[it.section] || {}).title || '', p: p, D: D, n: scored.filter(function (o) { return self.itemScore(o.r, it) != null; }).length };
        if (it.type === 'mcq') {
          o.opts = {}; 'ABCDEFGH'.slice(0, Math.max(4, (it.opts || []).length)).split('').forEach(function (L) { o.opts[L] = { all: 0, up: 0, lo: 0 }; });
          o.blank = 0;
          scored.forEach(function (x, j) { var a = (x.r.answers || {})[it.id]; if (!a) { o.blank++; return; } a = String(a).charAt(0).toUpperCase(); o.opts[a] = o.opts[a] || { all: 0, up: 0, lo: 0 }; o.opts[a].all++; if (j < g) o.opts[a].up++; if (j >= n - g) o.opts[a].lo++; });
          o.badDistractors = Object.keys(o.opts).filter(function (L) { return L !== it.ans && (it.opts || [])[L.charCodeAt(0) - 65] && (o.opts[L].all === 0 || o.opts[L].up > o.opts[L].lo); });
        }
        if (p == null) { o.diff = 'Not yet checked'; o.verdict = '—'; return o; }
        o.diff = p > 0.80 ? 'Very easy' : p > 0.60 ? 'Easy' : p > 0.40 ? 'Average' : p > 0.20 ? 'Difficult' : 'Very difficult';
        o.disc = D == null ? '—' : D >= 0.40 ? 'Very good' : D >= 0.30 ? 'Good' : D >= 0.20 ? 'Fair' : D >= 0 ? 'Poor' : 'Negative';
        var okP = p > 0.20 && p <= 0.80, okD = D == null || D >= 0.20;
        o.verdict = D != null && D < 0 ? 'Reject' : okP && okD ? 'Retain' : (!okP && !okD) ? 'Reject' : 'Revise';
        o.mastery = Math.round(p * 100);
        return o;
      });
    },
    /* skills of a group: [{key, name, mean%, above (learners > supportPct), n, items}] */
    skills: function (A, rows) {
      rows = rows.filter(function (r) { return !r.scoreOnly; });
      var self = this, sup = Number(P.state.settings.supportPct) || 50, keys = P.SKILLS.map(function (s) { return s[0]; }).concat(['comp']), out = {};
      var per = rows.map(function (r) { return { r: r, L: self.learner(r, A) }; });
      keys.forEach(function (k) {
        var v = per.filter(function (o) { return o.L.skills[k] && o.L.skills[k].t; }).map(function (o) { return { lrn: o.r.lrn, pct: Math.round(o.L.skills[k].e / o.L.skills[k].t * 100) }; });
        if (!v.length) return;
        out[k] = { key: k, name: k === 'comp' ? 'Reading Comprehension (overall)' : P.skillName(k), mean: Math.round(P.avg(v.map(function (x) { return x.pct; }))), above: v.filter(function (x) { return x.pct > sup; }).length, n: v.length, need: v.filter(function (x) { return x.pct <= sup; }).map(function (x) { return x.lrn; }), list: v };
      });
      return { skills: out, per: per };
    },
    /* skills from the daily PEARL quizzes (uses the dashboard rows: answers like "ABACD") */
    daily: function (daily) {
      var acc = {};
      daily.forEach(function (d) {
        var L = P.lessonById(d.lessonId); if (!L || !d.answers) return;
        String(d.answers).split('').forEach(function (a, i) {
          var q = (L.questions || [])[i]; if (!q) return;
          var k = P.lessonQSkill(L, i); acc[k] = acc[k] || { ok: 0, n: 0 }; acc[k].n++; if (a === q.ans) acc[k].ok++;
        });
      });
      return acc;
    }
  };
  P.INTERVENTIONS = {
    vocab: ['Daily word wall and word-of-the-day with the PEARL vocabulary', 'Context-clue mini-lessons (synonym, antonym, definition, example clues)', 'Flashcard pair drills and word-map (Frayer model) activities', 'Use-the-word sentence writing during the Write step'],
    literal: ['Re-read with a purpose: find-the-sentence-that-proves-it drills', 'Wh-question (who, what, when, where) chunked reading', 'Noting details and sequencing with graphic organizers', 'Paired oral reading with retelling'],
    inferential: ['Think-aloud modeling: "The text says… so I think…"', 'Making predictions and drawing conclusions with picture/text clues', 'Cause-and-effect and main-idea organizers', 'Guided practice with "why/how" questions from the daily passage'],
    kc: ['Real-life connection prompts (text-to-self, text-to-world)', 'Problem–solution and "What would you do?" scenarios', 'Reflection journals after each reading', 'Small-group discussion with sentence starters (I think… because…)'],
    rc: ['Chunked reading of short leveled passages (PEARL Beginner materials)', 'Before-during-after reading routine with guide questions', 'Summarizing with the 5W1H frame', 'One-on-one reading conferences with the teacher/ARAL facilitator'],
    comp: ['Intensive leveled reading sessions 3–5 times a week', 'Combine literal → inferential → knowledge construction questions per passage', 'Progress check every 2 weeks using a short comprehension quiz', 'Peer reading buddies (At Grade Level learners as mentors)']
  };

  /* ---------------- DEMO MODE ---------------- */
  P.Demo = {
    ready: null,
    init: function () {
      if (this.ready) return this.ready;
      this.ready = P.loadScript('gas-shim.js').then(function () { return P.loadScript('demo-server.js'); }).then(function () {
        var info = handle_({ action: 'info' });
        if (info.needsSetup) P.Demo.seed(info.salt);
      });
      return this.ready;
    },
    call: function (req) {
      return P.Demo.init().then(function () {
        return new Promise(function (res, rej) {
          setTimeout(function () {
            var out = JSON.parse(JSON.stringify(handle_(JSON.parse(JSON.stringify(req)))));
            if (!out.ok) { var e = new Error(out.error); e.server = true; rej(e); } else res(out);
          }, 120);
        });
      });
    },
    seed: function (salt) {
      var H = function (s) { return sha_(s); };
      var rnd = function (a, b) { var x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
      var SKD = { vocab: -0.05, literal: 0.08, inferential: -0.12, kc: -0.26, rc: -0.1 };
      // a learner's answers to a whole test (ability 0..1); returns the rec fields
      var takeTest = function (Aid, i, ability) {
        var A = (window.PEARL_DEFAULT_ASSESSMENTS || []).find(function (x) { return x.id === Aid; }); if (!A) return {};
        var answers = {}, auto = {}, sc = 0, tot = 0, man = 0;
        A.sections.forEach(function (sec, si) {
          sec.items.forEach(function (it, j) {
            var k = it.skill || sec.skill || P.guessSkill(sec.title), pts = Number(it.pts) || 1, r = rnd(i + 1, si * 50 + j + (Aid === 'POST-SAMPLE' ? 7 : 0));
            var p = Math.max(0.05, Math.min(0.97, ability + (SKD[k] || 0) + (rnd(j + 3, si + 11) - 0.5) * 0.5));
            var ok = r < p;
            if (it.type === 'mcq') { var wrong = 'ABCD'.replace(it.ans, ''); answers[it.id] = ok ? it.ans : wrong.charAt(rnd(j, i) < 0.5 ? 0 : Math.floor(rnd(i + 9, j) * 3)); auto[it.id] = ok ? pts : 0; tot += pts; if (ok) sc += pts; }
            else if (it.type === 'spelling') { answers[it.id] = ok ? it.word : String(it.word).replace(/e/, 'a'); auto[it.id] = ok ? pts : 0; tot += pts; if (ok) sc += pts; }
            else man += pts;
          });
        });
        return { answers: answers, auto: auto, autoScore: sc, autoTotal: tot, manualPending: man };
      };
      var dailyAnswers = function (L, score, i, d) {
        var qs = (L && L.questions) || [], map = P.DEFAULT_SETTINGS.skillMap, diff = { vocab: 0, literal: 1, inferential: 2, kc: 3, rc: 1.5 };
        var order = qs.map(function (q, k) { return { k: k, v: (diff[map[k]] || 1) + (k === 4 ? 0.4 : 0) + rnd(i + 2, d * 9 + k) * 2.2 }; }).sort(function (a, b) { return a.v - b.v; });
        var ok = {}; order.slice(0, score).forEach(function (o) { ok[o.k] = 1; });
        return qs.map(function (q, k) { return ok[k] ? q.ans : 'ABCD'.replace(q.ans, '').charAt(Math.floor(rnd(k, i + d) * 3)); });
      };
      var st = handle_({ action: 'setup', admin: { username: 'demo', name: 'Demo Coordinator', passHash: H(salt + '|demo|demo1234') }, settings: { schoolYear: '2025–2026' } });
      var T = st.token;
      handle_({ action: 'saveLessons', token: T, lessons: window.PEARL_DEFAULT_LESSONS, replaceAll: true });
      var As = JSON.parse(JSON.stringify(window.PEARL_DEFAULT_ASSESSMENTS)); As[0].open = true; As[2].open = true;
      handle_({ action: 'saveAssessment', token: T, assessments: As });
      // last school year (archived): a few graduates with their work, so the School year menu has a past year to open
      var old = ['Ramos', 'Tan', 'Lim', 'Uy', 'Go', 'Sy'].map(function (ln, i) { return { lrn: '1268' + ('00000000' + (52000 + i * 11)).slice(-8), first: ['Paula', 'Ken', 'Mika', 'Jun', 'Ella', 'Rey'][i], last: ln, middle: '', sex: i % 2 ? 'M' : 'F', grade: '12', section: '12-HUMSS', level: ['Beginner', 'Intermediate', 'Advanced'][i % 3] }; });
      handle_({ action: 'saveStudents', token: T, students: old });
      var past = new Date(); past.setDate(past.getDate() - 300);
      old.forEach(function (s, i) {
        var pin = H(salt + '|' + s.lrn + '|' + s.lrn.slice(-4));
        for (var d = 1; d <= 8 + i * 4; d++) handle_({ action: 'submitDaily', lrn: s.lrn, pinHash: pin, rec: { id: 'old-' + i + '-' + d, level: s.level, day: d, lessonId: s.level.charAt(0) + '-' + ('0' + d).slice(-2), title: 'Day ' + d, score: 2 + (i + d) % 4, total: 5, written: ['I learned something new today.'], wordCount: 20, audioStatus: 'recorded', audioSec: 60, completedAt: new Date(past.getTime() + d * 864e5).toISOString() } });
        handle_({ action: 'submitResult', lrn: s.lrn, pinHash: pin, rec: Object.assign({ id: 'oldpre-' + i, assessmentId: 'PRE-SAMPLE', title: 'PEARL Pre-Test (Sample)', type: 'pre', level: s.level, completedAt: past.toISOString() }, takeTest('PRE-SAMPLE', 40 + i, 0.35 + i * 0.07)) });
      });
      handle_({ action: 'closeYear', token: T, newSy: '2026–2027', keep: 'none' });
      handle_({ action: 'saveSettings', token: T, settings: { releasedDay: 40 } });
      handle_({ action: 'saveAssessment', token: T, assessments: [As[0], As[2]] }); // tests are closed at year start; reopen the samples for the demo
      var firsts = ['Angel', 'Mark', 'Jhon', 'Kyla', 'Bea', 'Carlo', 'Princess', 'Ralph', 'Jasmine', 'Kenneth', 'Mae', 'Joshua', 'Rica', 'Paolo', 'Lovely', 'Jericho', 'Trisha', 'Vince', 'Nicole', 'Aldrin', 'Shaira', 'Ivan', 'Cherry', 'Ronnel', 'Hazel', 'Dexter', 'Grace', 'Jomar', 'Kim', 'Rose'];
      var lasts = ['Abella', 'Bautista', 'Cabahug', 'Dalisay', 'Escaño', 'Flores', 'Gonzaga', 'Hilario', 'Ibañez', 'Jumawan', 'Lumapas', 'Macalisang', 'Navarro', 'Ompad', 'Pacatang', 'Quiñones', 'Rosales', 'Sumalinog', 'Tumulak', 'Ubas', 'Villanueva', 'Yap', 'Zamora', 'Alcantara', 'Borres', 'Cuizon', 'Dumdum', 'Gallardo', 'Lagura', 'Sarmiento'];
      var secs = ['11-HUMSS A', '11-TVL HE', '12-STEM', '12-TVL ICT'], levels = ['Beginner', 'Beginner', 'Beginner', 'Intermediate', 'Intermediate', 'Advanced'];
      var students = firsts.map(function (f, i) { return { lrn: '1278' + ('00000000' + (31000 + i * 37)).slice(-8), first: f, last: lasts[i], middle: '', sex: i % 2 ? 'M' : 'F', grade: secs[i % 4].slice(0, 2), section: secs[i % 4], level: levels[i % 6] }; });
      students.push({ lrn: '123456789012', first: 'Juan', last: 'Dela Cruz', middle: 'Santos', sex: 'M', grade: '11', section: '11-HUMSS A', level: 'Beginner' });
      handle_({ action: 'saveStudents', token: T, students: students });
      var base = new Date(), seeded = []; base.setHours(7, 30, 0, 0);
      students.slice(0, 30).forEach(function (s, i) {
        var pin = H(salt + '|' + s.lrn + '|' + s.lrn.slice(-4)), done = 3 + (i * 7) % 6, skill = 0.45 + (i % 5) * 0.11;
        for (var d = 1; d <= done; d++) {
          var when = new Date(base.getTime() - (8 - d) * 864e5 + (i * 3 + d * 5) * 60000);
          var score = Math.max(1, Math.min(5, Math.round(5 * (skill + d * 0.035) + ((i + d) % 3 - 1) * 0.6)));
          var lid = s.level.charAt(0) + '-' + ('0' + d).slice(-2), L = (window.PEARL_DEFAULT_LESSONS || []).find(function (x) { return x.id === lid; }) || { discussion: [], vocab: [] };
          var vw = (L.vocab || []).map(function (v) { return v.word.toLowerCase(); });
          var written = (L.discussion || []).map(function (q, k) {
            var t = (i * 3 + d + k) % 7, w1 = vw[(i + k) % Math.max(1, vw.length)] || 'learn', w2 = vw[(i + k + 2) % Math.max(1, vw.length)] || 'read';
            var core = q.replace(/\?$/, '').replace(/^(why|how|what|do|does|is|are|where|when|which|who|can|should|would)\s+/i, '').toLowerCase();
            return [
              'In my opinion, ' + core + ' matters to me because I want to ' + w1 + ' and grow every day. For example, my classmates and I talk about it after class.',
              'I think ' + core + ' is important. When I ' + w1 + ' something new, I feel more ' + w2 + ' and confident.',
              'i think ' + core + ' because it is good',
              'Based on the article, ' + core + ' can change how we live. I agree, and I will try to ' + w1 + ' more carefully at home and in school.',
              'For me, ' + core + ' is about being honest and careful. The word ' + w2 + ' reminds me to think before I act.',
              'Yes. ' + core + '.',
              'This is important because people need to ' + w1 + ' and ' + w2 + '. My family taught me this when I was young, and I still believe it today.'
            ][t];
          });
          var ac = window.PEARL_CHECK ? PEARL_CHECK.writing(L, written, s.level === 'Beginner' ? 8 : s.level === 'Intermediate' ? 15 : 25) : null; if (ac) delete ac.items;
          seeded.push({ id: 'seed-' + i + '-' + d, section: s.section, score: score, ac: ac });
          handle_({ action: 'submitDaily', lrn: s.lrn, pinHash: pin, rec: { id: 'seed-' + i + '-' + d, level: s.level, day: d, lessonId: lid, title: L.title || 'Day ' + d, score: score, total: 5, quiz: dailyAnswers(L, score, i, d), written: written, autoCheck: ac, wordCount: written.join(' ').split(/\s+/).length, vocabUsed: ac ? ac.used : [], reflection: { clear: 1 + (i % 3), smooth: 1 + ((i + d) % 3), words: 2 }, audioStatus: (i + d) % 6 ? 'recorded' : 'live', audioSec: 45 + (i * 5) % 50, completedAt: when.toISOString() } });
        }
        if (i < 26) handle_({ action: 'bindDevice', lrn: s.lrn, pinHash: pin, device: 'PH-DEMO' + (100 + i), info: ['Samsung A14', 'Redmi 12C', 'Vivo Y17s', 'OPPO A58', 'realme C55'][i % 5] + ' · Android 13 · Chrome' });
        var evs = [];
        if (i % 4 === 1) for (var k = 0; k < 1 + i % 5; k++) evs.push({ at: new Date(base.getTime() - k * 864e5).toISOString(), lrn: s.lrn, pinHash: pin, device: 'PH-DEMO' + (100 + i), event: 'left-app', detail: 'Day ' + (k + 1) + ' ' + s.level + ' (' + (k + 1) + 'x)' });
        if (i === 7) evs.push({ at: base.toISOString(), lrn: s.lrn, pinHash: pin, device: 'PH-DEMO' + (100 + i), event: 'screenshot-key', detail: 'Day 3 ' + s.level });
        if (evs.length) handle_({ action: 'logEvents', events: evs });
        var pre = Math.round(30 * (skill - 0.15)), post = Math.min(30, pre + 3 + i % 7);
        handle_({ action: 'submitResult', lrn: s.lrn, pinHash: pin, rec: Object.assign({ id: 'pre-' + i, assessmentId: 'PRE-SAMPLE', title: 'PEARL Pre-Test (Sample)', type: 'pre', level: s.level, completedAt: new Date(base.getTime() - 20 * 864e5).toISOString() }, takeTest('PRE-SAMPLE', i, skill - 0.12)) });
        if (i % 3 !== 0) handle_({ action: 'submitResult', lrn: s.lrn, pinHash: pin, rec: Object.assign({ id: 'post-' + i, assessmentId: 'POST-SAMPLE', title: 'PEARL Post-Test (Sample)', type: 'post', level: s.level, completedAt: new Date().toISOString() }, takeTest('POST-SAMPLE', i, skill + 0.02 + (i % 5) * 0.03)) });
      });
      // demo teachers: assigned sections and some checking already done (Teachers & Recognition)
      [['msantos', 'Maria Santos', '11-HUMSS A', 0.9, 1], ['jreyes', 'Jose Reyes', '11-TVL HE', 0.55, 0], ['acruz', 'Ana Cruz', '12-STEM', 1, 1]].forEach(function (t) {
        handle_({ action: 'saveUser', token: T, user: { username: t[0], name: t[1], role: 'teacher', sections: t[2], passHash: H(salt + '|' + t[0] + '|teach1234') } });
        var tok = handle_({ action: 'login', username: t[0], passHash: H(salt + '|' + t[0] + '|teach1234') }).token;
        var mine = seeded.filter(function (x) { return x.section === t[2]; }), n = Math.round(mine.length * t[3]);
        handle_({ action: 'gradeMany', token: tok, items: mine.slice(0, n).map(function (x, k) { return { recId: x.id, kind: 'daily', grade: { writingScore: x.ac ? x.ac.total : 9, writingMax: 12, stars: Math.max(1, x.score), comment: t[4] && k % 2 ? 'Good work! Try to use more of the new words next time.' : (t[4] ? 'Excellent! Your answers are clear and complete.' : ''), auto: !t[4] } }; }) });
      });
      // two teachers share 11-HUMSS A: the checking is split by learners' last names
      handle_({ action: 'saveUser', token: T, user: { username: 'lgarcia', name: 'Liza Garcia', role: 'teacher', sections: '11-HUMSS A', passHash: H(salt + '|lgarcia|teach1234') } });
      handle_({ action: 'saveSettings', token: T, settings: { checkSplit: { '11-humss a': { mode: 'name', map: { msantos: 'A-M', lgarcia: 'N-Z' }, order: ['lgarcia', 'msantos'] } } } });
      // v1.6: automatic opening schedule (today = Day 8 at 7:30 AM), a scheduled test, recovery emails, birthdays
      var st0 = new Date(), cnt = 0; st0.setHours(12, 0, 0, 0); while (cnt < 7) { st0.setDate(st0.getDate() - 1); if (st0.getDay() !== 0 && st0.getDay() !== 6) cnt++; }
      while (st0.getDay() === 0 || st0.getDay() === 6) st0.setDate(st0.getDate() + 1);
      var ymd = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
      var hol = new Date(); hol.setDate(hol.getDate() + 12);
      handle_({ action: 'saveSettings', token: T, settings: { schedule: { mode: 'auto', start: ymd(st0), time: '07:30', days: [1, 2, 3, 4, 5], skip: [{ date: '2026-12-08', note: 'Feast of the Immaculate Conception' }, { date: '2026-12-25', note: 'Christmas Day' }], tz: '' }, maxPerDay: 0 } });
      var tmr = new Date(); tmr.setDate(tmr.getDate() + 1); tmr.setHours(7, 30, 0, 0); var tmrEnd = new Date(tmr.getTime() + 90 * 60000);
      As[2].opensAt = ymd(tmr) + 'T07:30'; As[2].opensIso = tmr.toISOString(); As[2].closesAt = ymd(tmrEnd) + 'T09:00'; As[2].closesIso = tmrEnd.toISOString();
      handle_({ action: 'saveAssessment', token: T, assessments: [As[2]] });
      [['demo', 'coordinator@example.com'], ['msantos', 'maria.santos@example.com'], ['acruz', 'ana.cruz@example.com']].forEach(function (u) { var tk = handle_({ action: 'login', username: u[0], passHash: H(salt + '|' + u[0] + '|' + (u[0] === 'demo' ? 'demo1234' : 'teach1234')) }).token; handle_({ action: 'setMyEmail', token: tk, email: u[1] }); });
      handle_({ action: 'saveStudents', token: T, students: [{ lrn: '123456789012', birth: '2009-05-14' }] });
      // a learner who tried to log in on a classmate's phone (shows in the Security tab)
      var s26 = students[26], s3 = students[3];
      handle_({ action: 'bindDevice', lrn: s26.lrn, pinHash: H(salt + '|' + s26.lrn + '|' + s26.lrn.slice(-4)), device: 'PH-DEMO103', info: 'OPPO A58 · Android 13 · Chrome' });
      handle_({ action: 'logEvents', events: [{ at: base.toISOString(), lrn: s3.lrn, pinHash: H(salt + '|' + s3.lrn + '|' + s3.lrn.slice(-4)), device: 'PH-DEMO126', event: 'blocked-other-phone', detail: 'Registered phone …MO103' }] });
    },
    reset: function () { if (window.PEARL_DEMO_RESET) PEARL_DEMO_RESET(); }
  };
})();
