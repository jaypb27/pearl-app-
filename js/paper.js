/* PEARL App v1.8 — Paper answer sheets: print them, then scan them (phone camera or scanner images).
   For learners without a phone: tests (pre, post, releveling…) and daily lesson quizzes; written/oral parts get a score typed by the teacher. */
(function () {
  'use strict';
  var P = window.P, esc = P.esc, O = P.OMR;
  var PP = P.Paper = {};
  var raw = function (lrn) { return P.state.students.find(function (s) { return Number(s.lrn) === Number(lrn) || s.lrn === String(lrn); }); };

  /* ---------- print ---------- */
  var nOptsOf = function (items) { return Math.min(5, Math.max(2, Math.max.apply(null, [2].concat(items.map(function (it) { return (it.opts || []).filter(function (o) { return String(o || '').trim(); }).length; }))))); };
  // per = sheets per A4 page: 1 (full page) · 2 · 4 (compact cards)
  PP.testPages = function (A, learners, per) {
    var items = O.testItems(A), extras = O.testExtras(A), nOpts = nOptsOf(items);
    per = Number(per) || 1;
    if (per > 1 && items.length > O.MAX_CARD) { P.toast('This test has ' + items.length + ' multiple-choice items — more than fit on a small card (' + O.MAX_CARD + '). Printing 1 per page.'); per = 1; }
    var exNums = extras.map(function (it) { return P.assessmentItems(A).findIndex(function (x) { return x.id === it.id; }) + 1; });
    if (per > 1) {
      var lay2 = O.layout({ kind: 'test', n: items.length }, 2);
      var ex2 = extras.length ? 'Written / oral items ' + exNums.join(', ') + ': answer on a separate paper.' : '';
      return O.cardPages(learners.map(function (st) { return O.cardHtml({ st: st, title: A.title, sub: items.length + ' items', code: O.codeTest(A), lay: lay2, nOpts: nOpts, extras: ex2 }); }), per);
    }
    if (items.length > O.MAX_ITEMS) P.toast('Only the first ' + O.MAX_ITEMS + ' multiple-choice items fit on one sheet.');
    var lay = O.layout({ kind: 'test', n: Math.min(items.length, O.MAX_ITEMS) });
    var ex = extras.length ? '<b>Written / oral parts (' + extras.length + '):</b> answer on a separate sheet of paper with your name. ' + extras.map(function (it, k) { return 'Item ' + exNums[k] + ' (' + (Number(it.pts) || 1) + ' pt)'; }).join(', ') + '.' : '';
    return learners.map(function (st) { return O.pageHtml({ st: st, title: A.title, sub: items.length + ' multiple-choice items' + (A.timeMin ? ' · ' + A.timeMin + ' minutes' : ''), code: O.codeTest(A), lay: lay, nOpts: nOpts, extras: ex }); });
  };
  PP.dailyPages = function (subj, level, from, to, learners, per) {
    per = Number(per) || 1;
    var pages = [], cards = [], step = per > 1 ? O.F[2].daysPer : 8, ttl = (P.hasFil() ? P.subjName(subj) + ' · ' : '') + level + ' daily quizzes';
    learners.forEach(function (st) {
      for (var d = from; d <= to; d += step) {
        var n = Math.min(step, to - d + 1);
        if (per > 1) { cards.push(O.cardHtml({ st: st, title: ttl, sub: 'Days ' + d + '–' + (d + n - 1), code: O.codeDaily(subj, level, d, n), lay: O.layout({ kind: 'daily', startDay: d, nDays: n }, 2), nOpts: 4 })); continue; }
        var lay = O.layout({ kind: 'daily', startDay: d, nDays: n });
        var ex = '<b>For the teacher:</b> ' + Array.from({ length: n }, function (_, k) { return 'Day ' + (d + k) + ' — writing ____/12 · read aloud ☐'; }).join(' &nbsp;·&nbsp; ');
        pages.push(O.pageHtml({ st: st, title: ttl, sub: 'Days ' + d + '–' + (d + n - 1) + ' · 5 questions per day', code: O.codeDaily(subj, level, d, n), lay: lay, nOpts: 4, extras: ex }));
      }
    });
    return per > 1 ? O.cardPages(cards, per) : pages;
  };
  PP.handouts = function (subj, level, from, to, grade) {
    return P.lessonsFor(level, subj, grade).filter(function (L) { return Number(L.day) >= from && Number(L.day) <= to; }).map(function (L) {
      return '<div class="omr-page hand"><div class="hd-top"><b>Day ' + esc(L.day) + ' · ' + esc(level) + (P.hasFil() ? ' · ' + esc(P.subjName(subj)) : '') + '</b><span>' + esc(P.state.settings.appName) + '</span></div><h2>' + esc(L.title) + '</h2>' + (L.author ? '<div class="hd-by">' + esc(L.author) + '</div>' : '') +
        '<h3>Words for today</h3><ul class="hd-voc">' + (L.vocab || []).map(function (v) { return '<li><b>' + esc(v.word) + '</b>' + (v.pos ? ' <i>' + esc(v.pos) + '</i>' : '') + ' — ' + esc(v.def || '') + (v.ex ? '<br><span>“' + esc(v.ex) + '”</span>' : '') + '</li>'; }).join('') + '</ul>' +
        '<h3>Read</h3>' + (L.passage || []).filter(Boolean).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
        '<h3>Quiz — shade your answers on the answer sheet</h3><ol class="hd-q">' + (L.questions || []).map(function (q) { return '<li>' + esc(q.q) + '<div class="hd-o">' + (q.opts || []).map(function (o, k) { return '<span>' + 'ABCD'.charAt(k) + '. ' + esc(o) + '</span>'; }).join('') + '</div></li>'; }).join('') + '</ol>' +
        ((L.discussion || []).length ? '<h3>Write (on the back or a separate sheet)</h3><ol class="hd-d">' + L.discussion.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ol>' : '') + '</div>';
    });
  };
  PP.printDialog = function (opt) {
    opt = opt || {};
    var vis = (opt.learners || P.Paper.visible()).filter(function (s) { return s.active !== false; });
    var secs = P.sections().filter(function (x) { return vis.some(function (s) { return s.section === x; }); });
    var perSaved = 4; try { perSaved = Number(localStorage.getItem('pearl_omr_per')) || 4; } catch (e) { }
    var o = { per: perSaved, what: opt.A ? 'test' : 'daily', aid: opt.A ? opt.A.id : '', subj: P.subjNow(), level: 'Beginner', from: Math.max(1, P.releasedDay() - 4), to: Math.max(1, P.releasedDay()), hand: true, secs: {}, pick: {}, q: '' };
    try { o.mode = opt.learners ? 'all' : (localStorage.getItem('pearl_omr_who') || 'nophone'); } catch (e) { o.mode = 'nophone'; }
    (opt.secs || secs).forEach(function (x) { o.secs[x] = true; });
    var m = P.modal('🖨 Paper answer sheets', '', { wide: true, foot: '<span class="small muted grow" id="pcnt"></span><button class="btn ghost" data-x>Cancel</button><button class="btn" id="pgo">Make the sheets</button>' });
    var mb = P.$('.mb', m);
    var dash = function () { return (P.T && (P.T._dash || P.T.dash)) || { results: [], daily: [] }; };
    var base = function () { // learners in the ticked sections who can take this test / are in this level
      var A = P.state.assessments.find(function (a) { return a.id === o.aid; });
      return vis.filter(function (s) {
        if (!opt.learners && !o.secs[s.section]) return false;
        if (o.what === 'daily') return (P.lvOf(raw(s.lrn) || s, o.subj) || '') === o.level;
        return !A || P.forLearner(A, raw(s.lrn) || s) || P.retestGrant(A, raw(s.lrn) || s);
      });
    };
    var notYet = function (s) {
      var d = dash();
      if (o.what === 'test') return !(d.results || []).some(function (r) { return String(r.lrn) === String(s.lrn) && r.assessmentId === o.aid; });
      var need = o.to - o.from + 1, got = {};
      (d.daily || []).forEach(function (r) { if (String(r.lrn) === String(s.lrn) && (r.subject || 'en') === o.subj && Number(r.day) >= o.from && Number(r.day) <= o.to) got[r.day] = 1; });
      return Object.keys(got).length < need;
    };
    var who = function () {
      return base().filter(function (s) {
        if (o.mode === 'nophone') return !s.device;
        if (o.mode === 'notyet') return notYet(s);
        if (o.mode === 'pick') return !!o.pick[s.lrn];
        return true;
      });
    };
    var paint = function () {
      var tests = P.state.assessments.filter(function (A) { return P.subjOf(A) === o.subj; });
      mb.innerHTML = '<p class="small" style="margin-top:0">For learners without a phone: print a personal answer sheet (with their name and an ID code), let them shade the answers, then tap <b>📷 Scan sheets</b> to record the scores. Print on <b>A4 at 100%</b>.</p>' +
        (P.hasFil() ? '<div class="field"><label class="f">Program</label><div class="subj-seg sm">' + P.subjects().map(function (k) { return '<button type="button" data-ps="' + k + '" class="' + (o.subj === k ? 'on' : '') + '">' + esc(P.subjName(k)) + '</button>'; }).join('') + '</div></div>' : '') +
        '<div class="field"><label class="f">Answer sheets per A4 page</label><div class="seg">' + [[4, '4 per page (saves the most paper)'], [2, '2 per page (bigger bubbles)'], [1, '1 per page']].map(function (x) { return '<button type="button" data-pper="' + x[0] + '" class="' + (o.per === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div><p class="tiny muted" style="margin:4px 0 0">2 and 4 per page are small cards: cut along the dashed lines. Small cards fit up to ' + O.MAX_CARD + ' multiple-choice items or ' + O.F[2].daysPer + ' days of quizzes.</p></div>' +
        '<div class="seg" style="margin-bottom:10px"><button data-pw="test" class="' + (o.what === 'test' ? 'on' : '') + '">A test</button><button data-pw="daily" class="' + (o.what === 'daily' ? 'on' : '') + '">Daily lesson quizzes</button></div>' +
        (o.what === 'test' ? '<div class="field"><label class="f">Test</label><select class="in" id="paid"><option value="">— choose —</option>' + tests.map(function (A) { return '<option value="' + esc(A.id) + '" ' + (o.aid === A.id ? 'selected' : '') + '>' + esc(A.title) + '</option>'; }).join('') + '</select></div>'
          : '<div class="grid g3"><div class="field"><label class="f">Level</label><select class="in" id="plv">' + P.LEVELS.map(function (l) { return '<option ' + (o.level === l ? 'selected' : '') + '>' + l + '</option>'; }).join('') + '</select></div><div class="field"><label class="f">From day</label><input class="in" type="number" min="1" id="pfrom" value="' + o.from + '"></div><div class="field"><label class="f">To day</label><input class="in" type="number" min="1" id="pto" value="' + o.to + '"></div></div>' +
            '<label class="check small"><input type="checkbox" id="phand" ' + (o.hand ? 'checked' : '') + '> Also print the lessons (reading, words, quiz questions, writing task) as handouts</label><p class="tiny muted" style="margin:2px 0 8px">Up to 8 days fit on a full-page sheet, ' + O.F[2].daysPer + ' on a small card.</p>') +
        (opt.learners ? '<p class="small"><b>' + vis.length + '</b> learner(s) selected in the Learners list.</p>' : '<div class="field"><div class="row between" style="margin-bottom:4px"><label class="f" style="margin:0">Sections</label><span><button type="button" class="btn xs soft" data-sall>All</button> <button type="button" class="btn xs soft" data-snone>None</button></span></div><div class="pick-list cols">' + secs.map(function (x) { return '<label class="check small"><input type="checkbox" data-psec="' + esc(x) + '" ' + (o.secs[x] ? 'checked' : '') + '> ' + esc(x) + '</label>'; }).join('') + '</div></div>') +
        '<div class="field"><label class="f">Who gets an answer sheet</label><div class="seg wrap">' + [['all', 'Everyone'], ['nophone', 'No registered phone'], ['notyet', o.what === 'test' ? 'Has not taken this test' : 'Has not done these days'], ['pick', 'Choose learners…']].map(function (x) { return '<button type="button" data-pwho="' + x[0] + '" class="' + (o.mode === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
        (o.mode === 'pick' ? '<div class="card" style="padding:10px;margin-top:-4px"><div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:6px"><input class="in grow" id="pq" placeholder="🔍 Search a name or LRN" value="' + esc(o.q) + '" style="min-width:180px"><button type="button" class="btn xs soft" data-pkall>Tick all shown</button><button type="button" class="btn xs soft" data-pknone>Untick all</button></div><div id="pklist" class="pick-list" style="max-height:260px;overflow:auto"></div></div>' : '');
      P.$$('[data-ps]', mb).forEach(function (b) { b.onclick = function () { keep(); o.subj = b.dataset.ps; o.aid = ''; paint(); }; });
      P.$$('[data-pper]', mb).forEach(function (b) { b.onclick = function () { keep(); o.per = Number(b.dataset.pper); try { localStorage.setItem('pearl_omr_per', o.per); } catch (e) { } paint(); }; });
      P.$$('[data-pw]', mb).forEach(function (b) { b.onclick = function () { keep(); o.what = b.dataset.pw; paint(); }; });
      P.$$('[data-psec]', mb).forEach(function (el) { el.onchange = function () { o.secs[el.dataset.psec] = el.checked; count(); }; });
      P.$$('#paid, #plv, #pfrom, #pto, #phand', mb).forEach(function (el) { el.onchange = function () { keep(); if (o.mode === 'pick') pickList(); count(); }; });
      P.$$('[data-pwho]', mb).forEach(function (b) { b.onclick = function () { keep(); o.mode = b.dataset.pwho; try { if (!opt.learners) localStorage.setItem('pearl_omr_who', o.mode); } catch (e) { } paint(); }; });
      var sa = P.$('[data-sall]', mb); if (sa) sa.onclick = function () { secs.forEach(function (x) { o.secs[x] = true; }); keep(); paint(); };
      var sn = P.$('[data-snone]', mb); if (sn) sn.onclick = function () { secs.forEach(function (x) { o.secs[x] = false; }); keep(); paint(); };
      if (o.mode === 'pick') {
        P.$('#pq', mb).oninput = function (e) { o.q = e.target.value; pickList(); };
        P.$('[data-pkall]', mb).onclick = function () { shown().forEach(function (s) { o.pick[s.lrn] = true; }); pickList(); count(); };
        P.$('[data-pknone]', mb).onclick = function () { o.pick = {}; pickList(); count(); };
        pickList();
      }
      count();
    };
    var shown = function () { var q = o.q.trim().toLowerCase(); return P.sortBy(base(), function (s) { return s.section + P.name(s); }).filter(function (s) { return !q || P.name(s).toLowerCase().indexOf(q) >= 0 || String(s.lrn).indexOf(q) >= 0; }); };
    var pickList = function () {
      var box = P.$('#pklist', mb); if (!box) return;
      var L = shown();
      box.innerHTML = L.length ? L.map(function (s) { return '<label class="check small"><input type="checkbox" data-pk="' + esc(s.lrn) + '" ' + (o.pick[s.lrn] ? 'checked' : '') + '> ' + esc(P.name(s)) + ' <span class="tiny muted">' + esc(s.section) + (s.device ? '' : ' · no phone') + (notYet(s) ? '' : (o.what === 'test' ? ' · already took it' : ' · already done')) + '</span></label>'; }).join('') : '<p class="small muted">No learners match.</p>';
      P.$$('[data-pk]', box).forEach(function (el) { el.onchange = function () { if (el.checked) o.pick[el.dataset.pk] = true; else delete o.pick[el.dataset.pk]; count(); }; });
    };
    var keep = function () {
      var g = function (id) { return P.$(id, mb); };
      if (g('#paid')) o.aid = g('#paid').value;
      if (g('#plv')) { o.level = g('#plv').value; o.from = Math.max(1, Number(g('#pfrom').value) || 1); o.to = Math.max(o.from, Number(g('#pto').value) || o.from); o.hand = g('#phand').checked; }
    };
    var count = function () { var n = who().length; P.$('#pcnt', m).innerHTML = '<b>' + n + '</b> learner' + (n === 1 ? '' : 's'); return n; };
    paint();
    P.$('#pgo', m).onclick = function () {
      keep(); var list = P.sortBy(who(), function (s) { return s.section + P.name(s); });
      if (!list.length) return P.toast(o.mode === 'pick' ? 'Tick at least one learner.' : 'No learners match. Choose “Everyone” or other sections.');
      var pages;
      if (o.what === 'test') { var A = P.state.assessments.find(function (a) { return a.id === o.aid; }); if (!A) return P.toast('Choose a test.'); if (!O.testItems(A).length) return P.toast('This test has no multiple-choice items to scan. Written/oral items are scored by typing.'); pages = PP.testPages(A, list, o.per); }
      else {
        if (!P.lessonsFor(o.level, o.subj).some(function (L) { return Number(L.day) >= o.from && Number(L.day) <= o.to; })) return P.toast('There are no ' + o.level + ' lessons for those days.');
        pages = PP.dailyPages(o.subj, o.level, o.from, o.to, list, o.per);
        if (o.hand) pages = PP.handouts(o.subj, o.level, o.from, o.to).concat(pages);
      }
      m.close(); O.print(pages, o.what === 'test' ? 'Answer sheets' : 'Daily quiz sheets');
    };
  };

  /* ---------- scan ---------- */
  var specFor = function (dec, F) {
    var st = raw(dec.lrn); if (!st) return { error: 'Learner with LRN ' + dec.lrn + ' is not in the learner list.' };
    var c = O.parseCode(dec.code), fmt = (F && F.id) || 1;
    if (c.kind === 'test') {
      if (!c.A) return { error: 'The test on this sheet was not found (it may have been deleted).' };
      var items = O.testItems(c.A).slice(0, fmt === 2 ? O.MAX_CARD : O.MAX_ITEMS);
      return { kind: 'test', st: st, A: c.A, items: items, nOpts: nOptsOf(items), lay: O.layout({ kind: 'test', n: items.length }, fmt), fmt: fmt };
    }
    var lessons = O.dailyLessons(st, c.subj, c.level, c.startDay, c.nDays);
    return { kind: 'daily', st: st, c: c, lessons: lessons, nOpts: 4, lay: O.layout({ kind: 'daily', startDay: c.startDay, nDays: c.nDays }, fmt), fmt: fmt };
  };
  PP.specFor = specFor;
  PP.scanDialog = function () {
    var m = P.modal('📷 Scan paper answer sheets', '<p class="small" style="margin-top:0"><b>🎥 Live scan</b> is the fastest: hold each answer card under the camera — it reads by itself and beeps, then show the next one. You can also take photos, or choose photos / scanner images (JPG or PNG). A page with 2 or 4 cards is read all at once. Each card finds its learner by itself from the ID code.</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" data-live>🎥 Live scan</button><label class="btn soft">📷 Take a photo<input type="file" accept="image/*" capture="environment" hidden data-cam></label><label class="btn soft">🖼 Choose photos or scans<input type="file" accept="image/*" multiple hidden data-files></label><span class="grow"></span><button class="btn ok" id="saveall" disabled>Save all checked sheets</button></div>' +
      '<div id="scans" style="margin-top:12px"></div>', { wide: true, sticky: true });
    var list = P.$('#scans', m), cards = [], keys = {};
    var addRes = function (res, fname, box) {
      var k = res.lrn + ':' + res.code;
      if (res.ok && keys[k]) { if (box) box.remove(); P.toast('Already scanned: ' + P.name(res.spec.st) + ' — skipped'); return; }
      if (!box) { box = document.createElement('div'); box.className = 'card scan-card'; list.prepend(box); }
      var c = card(box, res, fname); if (c) { cards.push(c); keys[k] = c; } refresh();
    };
    var run = function (files) {
      Array.from(files || []).reduce(function (pr, f) {
        return pr.then(function () {
          var box = document.createElement('div'); box.className = 'card scan-card'; box.innerHTML = '<div class="small muted">Reading ' + esc(f.name || 'photo') + '…</div>'; list.prepend(box);
          return O.loadImage(f).then(function (img) { return new Promise(function (r) { setTimeout(function () { r(O.readAll(img, specFor)); }, 30); }); })
            .then(function (all) {
              var ok = all.filter(function (r) { return r.ok; });
              if (!ok.length) { var r0 = all.filter(function (r) { return !r.ok; })[0]; card(box, r0 || { ok: false, error: all.cands < 4 ? 'The black corner squares were not found. Take the photo from straight above, with the whole sheet or card inside the picture and good light.' : 'The ID code could not be read. Make sure the strip of small black boxes is clear and try another photo.' }, f.name); return; }
              ok.forEach(function (r, i) { addRes(r, f.name + (ok.length > 1 ? ' · card ' + (i + 1) : ''), i === 0 ? box : null); });
              all.filter(function (r) { return !r.ok; }).forEach(function (r) { var b2 = document.createElement('div'); b2.className = 'card scan-card'; list.prepend(b2); card(b2, r, f.name); });
            })
            .catch(function (e) { box.innerHTML = '<b style="color:var(--bad)">' + esc(f.name || 'Photo') + ':</b> ' + esc(e.message); });
        });
      }, Promise.resolve());
    };
    P.$('[data-cam]', m).onchange = function (e) { run(e.target.files); e.target.value = ''; };
    P.$('[data-files]', m).onchange = function (e) { run(e.target.files); e.target.value = ''; };
    P.$('[data-live]', m).onclick = function () { PP.live({ has: function (k) { return !!keys[k]; }, onCapture: function (r) { addRes(r, 'Live scan'); } }); };
    var refresh = function () { var n = cards.filter(function (c) { return !c.saved; }).length; var b = P.$('#saveall', m); b.disabled = !n; b.textContent = n ? 'Save all checked sheets (' + n + ')' : 'All saved'; };
    P.$('#saveall', m).onclick = function (e) {
      P.busy(e.target, true);
      cards.filter(function (c) { return !c.saved; }).reduce(function (pr, c) { return pr.then(function () { return c.save().catch(function () { }); }); }, Promise.resolve())
        .then(function () { P.busy(e.target, false); refresh(); P.loadDash(true); });
    };
    return m;
  };

  /* ---------- v1.9 live scan: the camera stays on and reads each card by itself (like ZipGrade) ---------- */
  var actx = null;
  function beep(ok) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain(); o.connect(g); g.connect(actx.destination);
      o.frequency.value = ok ? 1046 : 330; g.gain.setValueAtTime(0.25, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + (ok ? 0.18 : 0.35));
      o.start(); o.stop(actx.currentTime + (ok ? 0.2 : 0.36));
    } catch (e) { }
    try { if (navigator.vibrate) navigator.vibrate(ok ? 60 : [40, 60, 40]); } catch (e) { }
  }
  function scoreLine(r) {
    var sp = r.spec, picks = O.pick(r.marks);
    if (sp.kind === 'test') { var sc = 0, t = 0; sp.items.forEach(function (it, i) { var pts = Number(it.pts) || 1; t += pts; if (picks[i].a && picks[i].a === it.ans) sc += pts; }); return sc + '/' + t; }
    return 'Days ' + sp.c.startDay + '–' + (sp.c.startDay + sp.c.nDays - 1);
  }
  PP.live = function (opt) {
    opt = opt || {};
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return P.toast('Live scan needs a camera and a secure (https) page. Use “Take a photo” instead.', 'bad');
    var ov = document.createElement('div'); ov.className = 'lv-ov';
    ov.innerHTML = '<div class="lv-top"><b class="grow">🎥 Live scan</b><span class="lv-count" id="lvn">0</span><button class="btn sm soft hide" id="lvt">🔦 Light</button><button class="btn sm gold" id="lvd">Done</button></div>' +
      '<div class="lv-stage"><video playsinline muted autoplay></video><div class="lv-guide"></div><canvas></canvas><div class="lv-flash"></div><div class="lv-msg">Starting the camera…</div></div><div class="lv-list" id="lvl"><div class="muted">Hold one answer card at a time under the camera, flat and in good light, with its 4 black squares inside the picture.</div></div>';
    document.body.appendChild(ov);
    var video = P.$('video', ov), cv = P.$('canvas', ov), msg = P.$('.lv-msg', ov), flash = P.$('.lv-flash', ov), lst = P.$('#lvl', ov);
    var stream = null, timer = null, stopped = false, pend = {}, done = {}, n = 0, lastMsgAt = 0, torch = false;
    var say = function (t, cls, hold) { if (!hold && Date.now() < lastMsgAt) return; msg.className = 'lv-msg' + (cls ? ' ' + cls : ''); msg.textContent = t; if (hold) lastMsgAt = Date.now() + hold; };
    var stop = function () { stopped = true; clearTimeout(timer); if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); ov.remove(); if (opt.onDone) opt.onDone(n); };
    P.$('#lvd', ov).onclick = stop;
    var draw = function (all, G) {
      var cx = cv.getContext('2d'), W = cv.clientWidth, Hh = cv.clientHeight; cv.width = W; cv.height = Hh; cx.clearRect(0, 0, W, Hh);
      var vw = G.w, vh = G.h, sc = Math.min(W / vw, Hh / vh), ox = (W - vw * sc) / 2, oy = (Hh - vh * sc) / 2;
      all.forEach(function (r) {
        cx.beginPath(); r.quad.forEach(function (p, i) { var x = ox + p.x * sc, y = oy + p.y * sc; if (i) cx.lineTo(x, y); else cx.moveTo(x, y); }); cx.closePath();
        cx.lineWidth = 5; cx.strokeStyle = !r.ok ? '#EF4444' : done[r.lrn + ':' + r.code] ? '#F59E0B' : '#22C55E'; cx.stroke();
      });
    };
    var tick = function () {
      if (stopped) return;
      if (video.readyState >= 2 && video.videoWidth) {
        var G = O.gray(video, 1100), all = O.readAll(G, specFor, { noOverlay: true });
        draw(all, G);
        var ok = all.filter(function (r) { return r.ok; });
        if (!all.length) say('Point the camera at one answer card — keep all 4 black squares inside.');
        all.filter(function (r) { return !r.ok; }).forEach(function (r) { say(r.error, 'bad', 2500); });
        ok.forEach(function (r) {
          var k = r.lrn + ':' + r.code, sig = O.pick(r.marks).map(function (x) { return x.a || (x.why === 'multiple' ? '?' : '-'); }).join('');
          if (done[k] || (opt.has && opt.has(k))) { done[k] = done[k] || 1; say('Already scanned: ' + P.name(r.spec.st) + ' · show the next card', 'dup', 1500); return; }
          if (pend[k] !== sig) { pend[k] = sig; say('Hold still…'); return; } // the same reading twice in a row = steady
          done[k] = 1; n++; P.$('#lvn', ov).textContent = n;
          r.overlay = O.overlay(G, r, true);
          beep(true); flash.classList.add('on'); setTimeout(function () { flash.classList.remove('on'); }, 60);
          var line = scoreLine(r);
          say('✓ ' + P.name(r.spec.st) + ' · ' + line, 'ok', 1800);
          if (n === 1) lst.innerHTML = '';
          lst.insertAdjacentHTML('afterbegin', '<div><span>✓</span><b>' + esc(P.name(r.spec.st)) + '</b><span>' + esc(r.spec.st.section || '') + '</span><span>' + esc(line) + '</span></div>');
          if (opt.onCapture) opt.onCapture(r);
        });
      }
      timer = setTimeout(tick, 180);
    };
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } }).then(function (s) {
      if (stopped) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = s; video.srcObject = s; video.play().catch(function () { });
      var tr = s.getVideoTracks()[0], caps = tr && tr.getCapabilities ? tr.getCapabilities() : {};
      if (caps.torch) { var tb = P.$('#lvt', ov); tb.classList.remove('hide'); tb.onclick = function () { torch = !torch; tr.applyConstraints({ advanced: [{ torch: torch }] }).catch(function () { }); tb.classList.toggle('on', torch); }; }
      if (caps.focusMode && caps.focusMode.indexOf('continuous') >= 0) tr.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(function () { });
      say('Point the camera at one answer card — keep all 4 black squares inside.');
      tick();
    }).catch(function (e) {
      say('The camera could not start (' + (e.name === 'NotAllowedError' ? 'permission was not given' : e.message || e.name) + '). Allow the camera for this app, or use “Take a photo”.', 'bad', 60000);
    });
    return { stop: stop };
  };
  function card(box, res, fname) {
    if (!res.ok) { box.innerHTML = '<b style="color:var(--bad)">' + esc(fname || 'Photo') + ':</b> ' + esc(res.error); return null; }
    var sp = res.spec, st = sp.st, picks = O.pick(res.marks), ans = picks.map(function (p) { return p.a; });
    var extra = {}, daily = {};
    var dash = P.T._dash || P.T.dash || { daily: [], results: [] };
    var c = { saved: false };
    var paint = function () {
      var h = '<div class="scan-grid"><div class="scan-img"></div><div class="grow" style="min-width:0">' +
        '<div class="row between" style="flex-wrap:wrap"><div><b>' + esc(P.name(st)) + '</b> <span class="small muted">' + esc(st.section) + ' · LRN ' + esc(st.lrn) + '</span></div>' + (c.saved ? '<span class="chip ok">Saved ✓</span>' : '') + '</div>';
      if (sp.kind === 'test') {
        var A = sp.A, score = 0, total = 0;
        sp.items.forEach(function (it, i) { var pts = Number(it.pts) || 1; total += pts; if (ans[i] && ans[i] === it.ans) score += pts; });
        var prev = (dash.results || []).find(function (r) { return Number(r.lrn) === Number(st.lrn) && r.assessmentId === A.id; });
        h += '<div class="small">' + P.subjChip(A) + ' <b>' + esc(A.title) + '</b> · multiple choice: <b>' + score + ' / ' + total + '</b> (' + P.pct(score, total) + '%)</div>' +
          (prev ? '<div class="note small" style="margin:6px 0">⚠ ' + esc(P.cap(st.first)) + ' already has a result for this test (' + esc(P.fmtDate(prev.completedAt, true)) + '). Saving sets the earlier one aside and keeps this paper result.</div>' : '');
        h += answersGrid(sp.lay, picks, ans, function (i) { var it = sp.items[i]; return it.ans; });
        var ex = O.testExtras(A);
        if (ex.length) h += '<div class="small" style="margin-top:8px"><b>Written / oral items</b> (type the score, or leave blank to check later):</div><div class="row" style="gap:8px;flex-wrap:wrap">' + ex.map(function (it) { return '<label class="small">' + esc((it.q || it.type).slice(0, 40)) + ' <input class="in" style="width:70px;display:inline-block" type="number" min="0" max="' + (Number(it.pts) || 1) + '" data-ex="' + esc(it.id) + '" value="' + esc(extra[it.id] != null ? extra[it.id] : '') + '"> / ' + (Number(it.pts) || 1) + '</label>'; }).join('') + '</div>';
      } else {
        var cc = sp.c;
        h += '<div class="small">' + (P.hasFil() ? '<span class="chip subj-' + cc.subj + '">' + (cc.subj === 'fil' ? 'FIL' : 'ENG') + '</span> ' : '') + '<b>' + esc(cc.level) + ' daily quizzes · Days ' + cc.startDay + '–' + (cc.startDay + cc.nDays - 1) + '</b></div>';
        h += answersGrid(sp.lay, picks, ans, function (i) { var p = sp.lay[i], L = sp.lessons.find(function (x) { return Number(x.day) === p.day; }); return L && L.questions && L.questions[p.q] ? L.questions[p.q].ans : ''; });
        h += '<div class="scan-days">' + sp.lessons.map(function (L) {
          var idx = sp.lay.map(function (p, i) { return p.day === Number(L.day) ? i : -1; }).filter(function (i) { return i >= 0; });
          var sc = idx.filter(function (i, k) { return ans[i] && L.questions[k] && ans[i] === L.questions[k].ans; }).length, blank = idx.every(function (i) { return !ans[i]; });
          var d = daily[L.id] = daily[L.id] || { use: !blank };
          var had = (dash.daily || []).some(function (r) { return Number(r.lrn) === Number(st.lrn) && r.lessonId === L.id; });
          return '<div class="scan-day ' + (d.use ? '' : 'off') + '"><label class="check small"><input type="checkbox" data-du="' + esc(L.id) + '" ' + (d.use ? 'checked' : '') + '> <b>Day ' + esc(L.day) + '</b> quiz ' + sc + '/' + (L.questions || []).length + (had ? ' <span class="chip warn">already done</span>' : '') + '</label>' +
            '<label class="small">Writing <input class="in" type="number" min="0" max="12" style="width:64px;display:inline-block" data-dw="' + esc(L.id) + '" value="' + esc(d.w != null ? d.w : '') + '"> /12</label><label class="check small"><input type="checkbox" data-dr="' + esc(L.id) + '" ' + (d.read ? 'checked' : '') + '> Read aloud to me</label></div>';
        }).join('') + (cc.nDays > sp.lessons.length ? '<div class="tiny muted">Some days on this sheet have no lesson for this learner\'s level/grade and were skipped.</div>' : '') + '</div>';
      }
      h += '<div class="row" style="justify-content:flex-end;margin-top:8px">' + (c.saved ? '' : '<button class="btn sm" data-save>Save</button>') + '</div></div></div>';
      box.innerHTML = h;
      var im = P.$('.scan-img', box); res.overlay.style.width = '100%'; im.appendChild(res.overlay);
      P.$$('[data-ai]', box).forEach(function (b) { b.onclick = function () { var i = Number(b.dataset.ai), opts = ['', 'A', 'B', 'C', 'D', 'E'].slice(0, sp.nOpts + 1); ans[i] = opts[(opts.indexOf(ans[i]) + 1) % opts.length]; picks[i] = { a: ans[i], why: 'edited' }; paint(); }; });
      P.$$('[data-ex]', box).forEach(function (el) { el.onchange = function () { extra[el.dataset.ex] = el.value === '' ? null : Math.min(Number(el.max), Math.max(0, Number(el.value))); }; });
      P.$$('[data-du]', box).forEach(function (el) { el.onchange = function () { daily[el.dataset.du].use = el.checked; paint(); }; });
      P.$$('[data-dw]', box).forEach(function (el) { el.onchange = function () { daily[el.dataset.dw].w = el.value === '' ? null : Math.min(12, Math.max(0, Number(el.value))); }; });
      P.$$('[data-dr]', box).forEach(function (el) { el.onchange = function () { daily[el.dataset.dr].read = el.checked; }; });
      var sv = P.$('[data-save]', box); if (sv) sv.onclick = function (e) { P.busy(e.target, true); c.save().catch(function () { P.busy(e.target, false); }); };
    };
    c.save = function () {
      var now = new Date().toISOString(), tag = Date.now().toString(36), jobs = Promise.resolve(), grades = [];
      var payload = { lrn: st.lrn };
      if (sp.kind === 'test') {
        var A = sp.A, all = P.assessmentItems(A), answers = {}, auto = {}, aScore = 0, aTotal = 0, manual = 0;
        sp.items.forEach(function (it, i) { if (ans[i]) answers[it.id] = ans[i]; });
        all.forEach(function (it) { var pts = Number(it.pts) || 1; if (it.type === 'mcq') { aTotal += pts; var ok = answers[it.id] === it.ans; if (ok) aScore += pts; auto[it.id] = ok ? pts : 0; } else manual += pts; });
        var id = 'P-' + st.lrn + '-' + A.id + '-' + tag;
        payload.result = { id: id, subject: P.subjOf(A), assessmentId: A.id, title: A.title, type: A.type, level: P.lvOf(st, P.subjOf(A)), answers: answers, auto: auto, autoScore: aScore, autoTotal: aTotal, manualPending: manual, completedAt: now, paper: { scan: fname || '' } };
        var sc = {}; Object.keys(extra).forEach(function (k) { if (extra[k] != null) sc[k] = extra[k]; });
        if (Object.keys(sc).length) grades.push({ recId: id, kind: 'result', grade: { scores: sc, comment: 'Paper answer sheet' } });
        var prev = (dash.results || []).some(function (r) { return Number(r.lrn) === Number(st.lrn) && r.assessmentId === A.id; });
        if (prev) jobs = P.api('allowRetest', { assessmentId: A.id, lrns: [st.lrn], until: '', reason: 'Replaced by a paper answer sheet', revert: false, notify: false });
      } else {
        var cc = sp.c, sv = P.stuFor(st, cc.subj);
        payload.daily = sp.lessons.filter(function (L) { return daily[L.id] && daily[L.id].use; }).map(function (L) {
          var idx = sp.lay.map(function (p, i) { return p.day === Number(L.day) ? i : -1; }).filter(function (i) { return i >= 0; });
          var quiz = idx.map(function (i) { return ans[i] || ''; }), score = quiz.filter(function (a, k) { return a && L.questions[k] && a === L.questions[k].ans; }).length, d = daily[L.id];
          var id = 'P-' + st.lrn + '-' + L.id + '-' + tag;
          if (d.w != null || d.read) grades.push({ recId: id, kind: 'daily', grade: { writingScore: d.w != null ? d.w : undefined, writingMax: d.w != null ? 12 : undefined, liveOk: !!d.read, comment: 'Paper answer sheet' } });
          return { id: id, subject: cc.subj, level: L.level, day: L.day, lessonId: L.id, title: L.title, score: score, total: (L.questions || []).length, quiz: quiz, written: d.w != null ? ['(written on paper)'] : [], wordCount: 0, audioStatus: d.read ? 'live' : 'none', completedAt: now, cycle: Number(sv.cycle) || 0, paper: { scan: fname || '' } };
        });
        if (!payload.daily.length) { P.toast('Tick at least one day to save.'); return Promise.reject(new Error('nothing')); }
      }
      return jobs.then(function () { return P.api('submitPaper', payload, 120000); }).then(function (r) {
        return grades.reduce(function (pr, g) { return pr.then(function () { return P.api('grade', g); }); }, Promise.resolve()).then(function () { return r; });
      }).then(function (r) { c.saved = true; P.toast('Saved for ' + P.name(st) + (r.duplicates ? ' (' + r.duplicates + ' already saved)' : '') + ' ✓', 'ok'); paint(); })
        .catch(function (err) { if (err.message !== 'nothing') P.toast(err.network ? 'Saving needs internet. Keep the sheet and scan it again later.' : err.message, 'bad'); throw err; });
    };
    paint();
    return c;
  }
  function answersGrid(lay, picks, ans, key) {
    return '<div class="scan-ans">' + lay.map(function (p, i) {
      var k = key(i), a = ans[i], pk = picks[i], cls = !a ? (pk.why === 'multiple' ? 'multi' : 'blank') : (k && a === k ? 'ok' : 'no');
      return (p.head ? '<span class="scan-dh">' + esc(p.head) + '</span>' : '') + '<button class="sa ' + cls + (pk.why === 'light' ? ' light' : '') + '" data-ai="' + i + '" title="Tap to change">' + esc(p.label) + '<b>' + (a || (pk.why === 'multiple' ? '?' : '–')) + '</b></button>';
    }).join('') + '</div><div class="tiny muted">Green = correct, red = wrong, ? = two shaded (tap to choose), – = blank. Tap any answer to change it.</div>';
  }

  /* ---------- v1.8.1: encode paper answers by typing (any answer sheet) ---------- */
  var ENC_AUTO = function (it) { return it.type === 'mcq' || it.type === 'spelling' || (it.type === 'short' && it.accept); };
  var normName = function (x) { return String(x || '').toUpperCase().replace(/Ñ/g, 'N').replace(/[^A-Z ]+/g, ' ').replace(/\s+/g, ' ').trim(); };
  PP.matchLearner = function (txt, list) { // LRN or a name like "DELA CRUZ, JUAN S." / "Juan Dela Cruz"
    var t = String(txt || '').trim(); if (!t) return null;
    var dig = t.replace(/\D/g, '');
    if (dig.length >= 10 && dig.length === t.replace(/[\s'"]/g, '').length) return list.find(function (s) { return String(s.lrn) === dig; }) || null;
    var toks = normName(t).split(' ').filter(function (w) { return w.length > 1; }); if (!toks.length) return null;
    var best = null, bs = 0, tie = false;
    list.forEach(function (s) {
      var have = normName(P.name(s)).split(' '), n = toks.filter(function (w) { return have.indexOf(w) >= 0; }).length;
      var sc = n / toks.length; if (normName(s.last) && toks.indexOf(normName(s.last).split(' ')[0]) >= 0) sc += 0.01;
      if (sc > bs) { bs = sc; best = s; tie = false; } else if (sc === bs && sc > 0) tie = true;
    });
    return bs >= 0.66 && !tie ? best : null;
  };
  PP.encodeDialog = function (A, opt) {
    opt = opt || {};
    var all = P.assessmentItems(A), auto = all.filter(ENC_AUTO), manualItems = all.filter(function (it) { return !ENC_AUTO(it); });
    var counted = P.scoreItems(A), cTotal = P.sum(counted.map(function (it) { return Number(it.pts) || 1; }));
    var noOf = {}; all.forEach(function (it, i) { noOf[it.id] = i + 1; });
    var done = {}; (opt.data || []).forEach(function (o) { done[o.s.lrn] = o; });
    var pool = (opt.notYet || []).concat((opt.data || []).map(function (o) { return o.s; }));
    var KEY = 'pearl_enc_' + A.id, draft = {}; try { draft = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { }
    var st = { mode: draft.mode || 'ans', show: 'not', sec: opt.section || '', vals: draft.vals || {} };
    var secs = P.uniq ? P.uniq(pool.map(function (s) { return s.section; })) : pool.map(function (s) { return s.section; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    secs.sort();
    var keep = function () { try { localStorage.setItem(KEY, JSON.stringify({ mode: st.mode, vals: st.vals })); } catch (e) { } };
    var clean = function (v) { return String(v || '').toUpperCase().replace(/[\s,;|]+/g, ''); };
    var check = function (v) { // -> {n, score, bad:[item numbers], ok}
      var c = clean(v), score = 0, bad = [], ans = {}, au = {};
      auto.forEach(function (it, i) {
        var ch = c.charAt(i), pts = Number(it.pts) || 1;
        if (!ch || ch === '-' || ch === '.' || ch === '_' || ch === '*' || ch === '?') { if (it.type === 'mcq') au[it.id] = 0; else au[it.id] = 0; return; }
        if (it.type === 'mcq') {
          var nOpt = Math.max(2, (it.opts || []).filter(function (o) { return String(o || '').trim(); }).length);
          if (!/^[A-H]$/.test(ch) || ch.charCodeAt(0) - 65 >= nOpt) { bad.push(noOf[it.id]); return; }
          ans[it.id] = ch; au[it.id] = ch === it.ans ? pts : 0; if (ch === it.ans) score += pts;
        } else {
          if (ch !== '1' && ch !== '0' && ch !== '/' && ch !== 'X') { bad.push(noOf[it.id]); return; }
          var ok = ch === '1' || ch === '/'; ans[it.id] = ok ? '(paper: correct)' : '(paper: wrong)'; au[it.id] = ok ? pts : 0; if (ok) score += pts;
        }
      });
      var cScore = 0; counted.forEach(function (it) { if (au[it.id]) cScore += au[it.id]; });
      return { n: c.length, extra: c.length > auto.length, score: score, cScore: cScore, bad: bad, answers: ans, auto: au };
    };
    var rowsNow = function () {
      var L = st.show === 'all' ? pool : (opt.notYet || []);
      return P.sortBy(L.filter(function (s) { return !st.sec || s.section === st.sec; }), function (s) { return (s.section || '') + P.name(s); });
    };
    var hasMcq = auto.some(function (it) { return it.type === 'mcq'; }), hasOther = auto.some(function (it) { return it.type !== 'mcq'; });
    var guide = function () {
      if (st.mode === 'score') return 'Type the learner\'s score out of <b>' + cTotal + '</b>' + (A.scoreSecs && A.scoreSecs.length ? ' (the parts counted in the Percentage Score)' : '') + '. Score-only results count in the results, reports and placement, but <b>not in the item analysis</b>.';
      var g = 'Type the letter each learner shaded, in item order — <b>' + auto.length + ' characters</b> (items ' + (auto.length ? noOf[auto[0].id] + '–' + noOf[auto[auto.length - 1].id] : '') + '). Example: <code>ABDCA BCDDA</code> (spaces are ignored). Use <code>-</code> for no answer.';
      if (hasOther) g += ' For spelling / short-answer items type <code>1</code> if correct or <code>0</code> if wrong.';
      if (manualItems.length) g += ' Written / oral items (' + manualItems.map(function (it) { return noOf[it.id]; }).join(', ') + ') are not typed here — check them later with <b>Check</b>.';
      return g + ' Press <b>Enter</b> to go to the next learner. These answers count in the <b>item analysis</b>.';
    };
    var m = P.modal('✍ Encode paper answers: ' + esc(A.title), '<div id="encb"></div>', { wide: true, foot: '<span class="small muted grow" id="encsum"></span><button class="btn soft" data-x2>Close</button><button class="btn ok" id="encsave">Save</button>' });
    var box = P.$('#encb', m);
    var paintRow = function (tr, s) {
      var v = st.vals[s.lrn], out = P.$('.enc-st', tr);
      if (v == null || v === '') { out.innerHTML = '<span class="muted">—</span>'; tr.classList.remove('enc-bad'); return; }
      if (st.mode === 'score') {
        var n = Number(v), okS = v !== '' && !isNaN(n) && n >= 0 && n <= cTotal;
        tr.classList.toggle('enc-bad', !okS);
        out.innerHTML = okS ? '<b>' + Math.round(n / (cTotal || 1) * 100) + '%</b> · ' + esc(P.interp(Math.round(n / (cTotal || 1) * 100)).name || '') : '<span class="bad-t">0 to ' + cTotal + ' only</span>';
        return;
      }
      var r = check(v), msg = [];
      if (r.bad.length) msg.push('<span class="bad-t">check item ' + r.bad.slice(0, 5).join(', ') + (r.bad.length > 5 ? '…' : '') + '</span>');
      if (r.extra) msg.push('<span class="bad-t">' + (r.n - auto.length) + ' too many</span>');
      else if (r.n < auto.length) msg.push('<span class="warn-t">' + r.n + '/' + auto.length + ' typed</span>');
      tr.classList.toggle('enc-bad', !!(r.bad.length || r.extra));
      out.innerHTML = '<b>' + r.cScore + '/' + cTotal + '</b> · ' + Math.round(r.cScore / (cTotal || 1) * 100) + '%' + (msg.length ? ' · ' + msg.join(' · ') : '');
    };
    var summary = function () {
      var L = rowsNow(), n = L.filter(function (s) { return st.vals[s.lrn] != null && st.vals[s.lrn] !== ''; }).length;
      P.$('#encsum', m).textContent = n + ' of ' + L.length + ' learner(s) encoded' + (Object.keys(st.vals).length > n ? ' · ' + (Object.keys(st.vals).length - n) + ' more in other sections' : '');
    };
    var paint = function () {
      var L = rowsNow();
      box.innerHTML = '<div class="row" style="gap:8px;margin-bottom:8px;flex-wrap:wrap">' +
        '<div class="seg sm"><button data-em="ans" class="' + (st.mode === 'ans' ? 'on' : '') + '"' + (auto.length ? '' : ' disabled') + '>Answers per item</button><button data-em="score" class="' + (st.mode === 'score' ? 'on' : '') + '">Score only</button></div>' +
        '<select class="in" id="esec" style="max-width:200px"><option value="">All sections</option>' + secs.map(function (x) { return '<option' + (x === st.sec ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select>' +
        '<select class="in" id="eshow" style="max-width:240px"><option value="not"' + (st.show === 'not' ? ' selected' : '') + '>Not yet taken (' + (opt.notYet || []).length + ')</option><option value="all"' + (st.show === 'all' ? ' selected' : '') + '>Everyone (a new entry replaces the old result)</option></select>' +
        '<span class="grow"></span><button class="btn soft sm" id="epaste">📋 Paste from Excel / Sheets / SURI</button></div>' +
        '<div class="note2 small" style="margin:0 0 8px">' + guide() + '</div>' +
        (st.mode === 'ans' && hasMcq ? '<div class="tiny muted" style="margin-bottom:6px">Key check: ' + auto.length + ' items · ' + auto.filter(function (it) { return it.type === 'mcq'; }).length + ' multiple choice</div>' : '') +
        (L.length ? '<div class="tbl-wrap"><table class="tbl enc-tbl"><thead><tr><th>#</th><th>Learner</th><th>Section</th><th>' + (st.mode === 'score' ? 'Score / ' + cTotal : 'Answers (items in order)') + '</th><th>Result</th></tr></thead><tbody>' +
          L.map(function (s, i) {
            var o = done[s.lrn];
            return '<tr data-r="' + esc(s.lrn) + '"><td class="tiny muted">' + (i + 1) + '</td><td><b>' + esc(P.name(s)) + '</b>' + (o ? '<div class="tiny warn-t">has a result: ' + o.rp.score + '/' + o.rp.total + ' — saving replaces it</div>' : '') + '</td><td class="small">' + esc(s.section) + '</td><td>' +
              (st.mode === 'score' ? '<input class="in enc-in" data-e="' + esc(s.lrn) + '" type="number" inputmode="numeric" min="0" max="' + cTotal + '" style="width:110px" value="' + esc(st.vals[s.lrn] == null ? '' : st.vals[s.lrn]) + '">'
                : '<input class="in enc-in mono" data-e="' + esc(s.lrn) + '" autocomplete="off" autocapitalize="characters" spellcheck="false" style="min-width:260px;width:100%;letter-spacing:2px;text-transform:uppercase" placeholder="' + esc(auto.slice(0, 10).map(function (it) { return it.type === 'mcq' ? '•' : '1'; }).join('')) + '…" value="' + esc(st.vals[s.lrn] || '') + '">') +
              '</td><td class="small enc-st"></td></tr>';
          }).join('') + '</tbody></table></div>' : '<p class="muted">No learners here. ' + (st.show === 'not' ? 'Everyone has taken it — choose “Everyone” to replace a result.' : '') + '</p>');
      P.$$('[data-em]', box).forEach(function (b) { b.onclick = function () { if (st.mode === b.dataset.em) return; var has = Object.keys(st.vals).length; var go = function () { st.mode = b.dataset.em; st.vals = {}; keep(); paint(); }; if (has) P.confirm('Switching clears what you typed (' + has + ' learner(s)). Continue?', 'Switch').then(function (ok) { if (ok) go(); }); else go(); }; });
      P.$('#esec', box).onchange = function (e) { st.sec = e.target.value; paint(); };
      P.$('#eshow', box).onchange = function (e) { st.show = e.target.value; paint(); };
      P.$('#epaste', box).onclick = pasteDialog;
      var ins = P.$$('[data-e]', box);
      ins.forEach(function (inp, k) {
        var tr = inp.closest('tr'), s = L[k];
        paintRow(tr, s);
        inp.oninput = function () { var v = inp.value; if (v === '') delete st.vals[s.lrn]; else st.vals[s.lrn] = st.mode === 'score' ? v : v.toUpperCase(); keep(); paintRow(tr, s); summary(); };
        inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); var nx = ins[k + 1]; if (nx) { nx.focus(); nx.select && nx.select(); } } };
      });
      summary();
    };
    var pasteDialog = function () {
      var pm = P.modal('📋 Paste from a spreadsheet', '<p class="small" style="margin-top:0">Copy the rows from Excel, Google Sheets or SURI and paste them here. Each row: the learner\'s <b>LRN or name</b>, then ' + (st.mode === 'score' ? 'the <b>score</b>.' : 'the answers — either all in one cell (<code>ABDCA…</code>) or one cell per item.') + ' A header row is skipped.</p><textarea class="in mono" id="ptxt" rows="10" style="width:100%" placeholder="123456789012\tABDCABCDDA…\nDela Cruz, Juan S.\tB\tD\tC\tA…"></textarea><div id="pres" class="small" style="margin-top:6px"></div>',
        { foot: '<button class="btn soft" data-x2>Cancel</button><button class="btn ok" id="pgo">Fill in</button>' });
      P.$('[data-x2]', pm).onclick = function () { pm.close(); };
      P.$('#pgo', pm).onclick = function () {
        var lines = P.$('#ptxt', pm).value.split(/\r?\n/).filter(function (x) { return x.trim(); }), got = 0, miss = [];
        lines.forEach(function (ln) {
          var cells = ln.split(ln.indexOf('\t') >= 0 ? '\t' : /[,;]/).map(function (c) { return c.trim().replace(/^"|"$/g, ''); });
          var who = null, ci = -1;
          cells.forEach(function (c, i) { if (who) return; if (/^\d{10,13}$/.test(c.replace(/\s/g, ''))) { who = PP.matchLearner(c, pool); ci = i; } });
          if (!who) { for (var i = 0; i < cells.length && !who; i++) { if (/[A-Za-z]{3,}/.test(cells[i]) && !/^[A-Ha-h\-\s.]+$/.test(cells[i]) || cells[i].indexOf(',') >= 0) { who = PP.matchLearner(cells[i], pool); ci = i; } } }
          if (!who) { if (!/lrn|name|learner|student|pangalan/i.test(ln)) miss.push(cells.slice(0, 2).join(' ')); return; }
          var rest = cells.filter(function (c, i) { return i !== ci && i > ci; });
          if (st.mode === 'score') { var num = rest.map(Number).filter(function (n, i) { return rest[i] !== '' && !isNaN(n); }); if (!num.length) { miss.push(P.name(who) + ' (no score)'); return; } st.vals[who.lrn] = String(num[0]); got++; return; }
          var one = rest.filter(function (c) { return c.replace(/\s/g, '').length >= Math.min(5, auto.length) && /^[A-Ha-h01\-\s._*?\/xX]+$/.test(c); })[0];
          var v = one != null ? one : rest.filter(function (c) { return c.length <= 1 && (c === '' || /^[A-Ha-h01\-.*?xX\/]$/.test(c)); }).map(function (c) { return c || '-'; }).join('');
          v = clean(v).replace(/-+$/, ''); if (!v) { miss.push(P.name(who) + ' (no answers)'); return; }
          st.vals[who.lrn] = v; got++;
        });
        keep();
        if (miss.length) { P.$('#pres', pm).innerHTML = '<b>' + got + '</b> filled in. <span class="bad-t">Not matched (' + miss.length + '):</span> ' + esc(miss.slice(0, 15).join('; ')) + (miss.length > 15 ? '…' : '') + '<br>Fix these rows or type them in the list.'; P.$('#pgo', pm).textContent = 'Close'; P.$('#pgo', pm).onclick = function () { pm.close(); }; }
        else { pm.close(); P.toast(got + ' learner(s) filled in — check them, then Save', 'ok'); }
        if (got && Object.keys(st.vals).some(function (l) { return done[l]; }) && st.show === 'not') st.show = 'all';
        paint();
      };
    };
    P.$('[data-x2]', m).onclick = function () { m.close(); };
    P.$('#encsave', m).onclick = function (e) {
      var lrns = Object.keys(st.vals).filter(function (l) { return st.vals[l] !== '' && pool.some(function (s) { return s.lrn === l; }); });
      if (!lrns.length) return P.toast('Type at least one learner\'s answers first.');
      var bad = [], short = [], items = [], now = new Date().toISOString(), tag = Date.now().toString(36);
      lrns.forEach(function (l) {
        var s = pool.find(function (x) { return x.lrn === l; }), v = st.vals[l], id = 'E-' + l + '-' + A.id + '-' + tag, base = { id: id, subject: P.subjOf(A), assessmentId: A.id, title: A.title, type: A.type, level: P.lvOf(raw(l) || s, P.subjOf(A)), completedAt: now, paper: { typed: true } };
        if (st.mode === 'score') {
          var n = Number(v); if (isNaN(n) || n < 0 || n > cTotal) { bad.push(P.name(s)); return; }
          items.push({ lrn: l, result: Object.assign(base, { answers: {}, auto: {}, autoScore: n, autoTotal: cTotal, manualPending: 0, scoreOnly: { score: n, total: cTotal } }) });
        } else {
          var r = check(v); if (r.bad.length || r.extra) { bad.push(P.name(s)); return; }
          if (r.n < auto.length) short.push(P.name(s));
          var mp = P.sum(manualItems.map(function (it) { return Number(it.pts) || 1; }));
          items.push({ lrn: l, result: Object.assign(base, { answers: r.answers, auto: r.auto, autoScore: r.score, autoTotal: P.sum(auto.map(function (it) { return Number(it.pts) || 1; })), manualPending: mp }) });
        }
      });
      if (bad.length) return P.toast('Please fix the red rows first: ' + bad.slice(0, 4).join('; ') + (bad.length > 4 ? '…' : ''), 'bad');
      var replace = items.filter(function (x) { return done[x.lrn]; }).map(function (x) { return x.lrn; });
      var q = '<b>' + items.length + '</b> learner(s) will be saved' + (st.mode === 'score' ? ' as <b>score only</b> (not in the item analysis)' : ' with their answers per item') + '.' +
        (short.length ? '<br><span class="warn-t">' + short.length + ' have fewer answers than items</span> — the missing items count as no answer: ' + esc(short.slice(0, 5).join('; ')) + (short.length > 5 ? '…' : '') : '') +
        (replace.length ? '<br><b>' + replace.length + '</b> already have a result — it will be set aside (voided) and replaced.' : '');
      P.confirm(q, 'Save').then(function (ok) {
        if (!ok) return;
        var btn = P.$('#encsave', m); P.busy(btn, true);
        var job = replace.length ? P.api('allowRetest', { assessmentId: A.id, lrns: replace, until: '', reason: 'Replaced by encoded paper answers', revert: false, notify: false }) : Promise.resolve();
        var saved = 0, dup = 0, errs = [];
        var chunks = []; for (var i = 0; i < items.length; i += 20) chunks.push(items.slice(i, i + 20));
        job.then(function () {
          return chunks.reduce(function (pr, ch, k) { return pr.then(function () { P.$('#encsum', m).textContent = 'Saving… ' + Math.min(items.length, (k + 1) * 20) + ' of ' + items.length; return P.api('submitPaperMany', { items: ch }, 180000).then(function (r) { saved += r.saved || 0; dup += r.duplicates || 0; errs = errs.concat(r.errors || []); ch.forEach(function (x) { if (!(r.errors || []).some(function (e) { return e.indexOf(x.lrn + ':') === 0; })) delete st.vals[x.lrn]; }); keep(); }); }); }, Promise.resolve());
        }).then(function () {
          P.busy(btn, false);
          if (errs.length) { P.toast(saved + ' saved · ' + errs.length + ' not saved: ' + errs[0], 'bad'); paint(); return; }
          try { localStorage.removeItem(KEY); } catch (e) { }
          P.toast(saved + ' paper result(s) saved ✓' + (dup ? ' (' + dup + ' already saved)' : ''), 'ok'); m.close(); if (opt.onDone) opt.onDone();
        }).catch(function (err) { P.busy(btn, false); P.toast(err.network ? 'Saving needs internet. What you typed is kept on this device — tap Save again when online.' : err.message, 'bad'); paint(); });
      });
    };
    paint();
    setTimeout(function () { var f = P.$('[data-e]', box); if (f) f.focus(); }, 80);
  };
  PP.visible = function () { return P.visibleStudents ? P.visibleStudents() : P.studs(); };
})();
