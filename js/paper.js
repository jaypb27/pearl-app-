/* PEARL App v1.8 — Paper answer sheets: print them, then scan them (phone camera or scanner images).
   For learners without a phone: tests (pre, post, releveling…) and daily lesson quizzes; written/oral parts get a score typed by the teacher. */
(function () {
  'use strict';
  var P = window.P, esc = P.esc, O = P.OMR;
  var PP = P.Paper = {};
  var raw = function (lrn) { return P.state.students.find(function (s) { return Number(s.lrn) === Number(lrn) || s.lrn === String(lrn); }); };

  /* ---------- print ---------- */
  PP.testPages = function (A, learners) {
    var items = O.testItems(A), extras = O.testExtras(A);
    if (items.length > O.MAX_ITEMS) P.toast('Only the first ' + O.MAX_ITEMS + ' multiple-choice items fit on one sheet.');
    var nOpts = Math.min(5, Math.max(2, Math.max.apply(null, [2].concat(items.map(function (it) { return (it.opts || []).filter(function (o) { return String(o || '').trim(); }).length; })))));
    var lay = O.layout({ kind: 'test', n: Math.min(items.length, O.MAX_ITEMS) });
    var ex = extras.length ? '<b>Written / oral parts (' + extras.length + '):</b> answer on a separate sheet of paper with your name. ' + extras.map(function (it) { return 'Item ' + (P.assessmentItems(A).indexOf(P.assessmentItems(A).find(function (x) { return x.id === it.id; })) + 1) + ' (' + (Number(it.pts) || 1) + ' pt)'; }).join(', ') + '.' : '';
    return learners.map(function (st) { return O.pageHtml({ st: st, title: A.title, sub: items.length + ' multiple-choice items' + (A.timeMin ? ' · ' + A.timeMin + ' minutes' : ''), code: O.codeTest(A), lay: lay, nOpts: nOpts, extras: ex }); });
  };
  PP.dailyPages = function (subj, level, from, to, learners) {
    var pages = [];
    learners.forEach(function (st) {
      for (var d = from; d <= to; d += 8) {
        var n = Math.min(8, to - d + 1), lay = O.layout({ kind: 'daily', startDay: d, nDays: n });
        var ex = '<b>For the teacher:</b> ' + Array.from({ length: n }, function (_, k) { return 'Day ' + (d + k) + ' — writing ____/12 · read aloud ☐'; }).join(' &nbsp;·&nbsp; ');
        pages.push(O.pageHtml({ st: st, title: (P.hasFil() ? P.subjName(subj) + ' · ' : '') + level + ' daily quizzes', sub: 'Days ' + d + '–' + (d + n - 1) + ' · 5 questions per day', code: O.codeDaily(subj, level, d, n), lay: lay, nOpts: 4, extras: ex }));
      }
    });
    return pages;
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
    var o = { what: opt.A ? 'test' : 'daily', aid: opt.A ? opt.A.id : '', subj: P.subjNow(), level: 'Beginner', from: Math.max(1, P.releasedDay() - 4), to: Math.max(1, P.releasedDay()), hand: true, noPhone: !opt.learners, secs: {} };
    (opt.secs || secs).forEach(function (x) { o.secs[x] = true; });
    var m = P.modal('🖨 Paper answer sheets', '', { wide: true, foot: '<span class="small muted grow" id="pcnt"></span><button class="btn ghost" data-x>Cancel</button><button class="btn" id="pgo">Make the sheets</button>' });
    var mb = P.$('.mb', m);
    var who = function () {
      return vis.filter(function (s) {
        if (!opt.learners && !o.secs[s.section]) return false;
        if (o.noPhone && s.device) return false;
        if (o.what === 'daily') return (P.lvOf(raw(s.lrn) || s, o.subj) || '') === o.level;
        var A = P.state.assessments.find(function (a) { return a.id === o.aid; });
        return !A || P.forLearner(A, raw(s.lrn) || s);
      });
    };
    var paint = function () {
      var tests = P.state.assessments.filter(function (A) { return P.subjOf(A) === o.subj; });
      mb.innerHTML = '<p class="small" style="margin-top:0">For learners without a phone: print a personal answer sheet (with their name and an ID code), let them shade the answers, then tap <b>📷 Scan sheets</b> to record the scores. Print on <b>A4 at 100%</b>.</p>' +
        (P.hasFil() ? '<div class="field"><label class="f">Program</label><div class="subj-seg sm">' + P.subjects().map(function (k) { return '<button type="button" data-ps="' + k + '" class="' + (o.subj === k ? 'on' : '') + '">' + esc(P.subjName(k)) + '</button>'; }).join('') + '</div></div>' : '') +
        '<div class="seg" style="margin-bottom:10px"><button data-pw="test" class="' + (o.what === 'test' ? 'on' : '') + '">A test</button><button data-pw="daily" class="' + (o.what === 'daily' ? 'on' : '') + '">Daily lesson quizzes</button></div>' +
        (o.what === 'test' ? '<div class="field"><label class="f">Test</label><select class="in" id="paid"><option value="">— choose —</option>' + tests.map(function (A) { return '<option value="' + esc(A.id) + '" ' + (o.aid === A.id ? 'selected' : '') + '>' + esc(A.title) + '</option>'; }).join('') + '</select></div>'
          : '<div class="grid g3"><div class="field"><label class="f">Level</label><select class="in" id="plv">' + P.LEVELS.map(function (l) { return '<option ' + (o.level === l ? 'selected' : '') + '>' + l + '</option>'; }).join('') + '</select></div><div class="field"><label class="f">From day</label><input class="in" type="number" min="1" id="pfrom" value="' + o.from + '"></div><div class="field"><label class="f">To day</label><input class="in" type="number" min="1" id="pto" value="' + o.to + '"></div></div>' +
            '<label class="check small"><input type="checkbox" id="phand" ' + (o.hand ? 'checked' : '') + '> Also print the lessons (reading, words, quiz questions, writing task) as handouts</label><p class="tiny muted" style="margin:2px 0 8px">Up to 8 days fit on one answer sheet.</p>') +
        (opt.learners ? '<p class="small"><b>' + vis.length + '</b> selected learner(s).</p>' : '<div class="field"><label class="f">Sections</label><div class="pick-list cols">' + secs.map(function (x) { return '<label class="check small"><input type="checkbox" data-psec="' + esc(x) + '" ' + (o.secs[x] ? 'checked' : '') + '> ' + esc(x) + '</label>'; }).join('') + '</div></div>') +
        '<label class="check small"><input type="checkbox" id="pnoph" ' + (o.noPhone ? 'checked' : '') + '> Only learners <b>without a registered phone</b></label>';
      P.$$('[data-ps]', mb).forEach(function (b) { b.onclick = function () { keep(); o.subj = b.dataset.ps; o.aid = ''; paint(); }; });
      P.$$('[data-pw]', mb).forEach(function (b) { b.onclick = function () { keep(); o.what = b.dataset.pw; paint(); }; });
      P.$$('[data-psec]', mb).forEach(function (el) { el.onchange = function () { o.secs[el.dataset.psec] = el.checked; count(); }; });
      P.$$('#paid, #plv, #pfrom, #pto, #phand, #pnoph', mb).forEach(function (el) { el.onchange = function () { keep(); count(); }; });
      count();
    };
    var keep = function () {
      var g = function (id) { return P.$(id, mb); };
      if (g('#paid')) o.aid = g('#paid').value;
      if (g('#plv')) { o.level = g('#plv').value; o.from = Math.max(1, Number(g('#pfrom').value) || 1); o.to = Math.max(o.from, Number(g('#pto').value) || o.from); o.hand = g('#phand').checked; }
      o.noPhone = g('#pnoph').checked;
    };
    var count = function () { var n = who().length; P.$('#pcnt', m).innerHTML = '<b>' + n + '</b> learner' + (n === 1 ? '' : 's'); return n; };
    paint();
    P.$('#pgo', m).onclick = function () {
      keep(); var list = P.sortBy(who(), function (s) { return s.section + P.name(s); });
      if (!list.length) return P.toast('No learners match. Untick “without a registered phone” or choose other sections.');
      var pages;
      if (o.what === 'test') { var A = P.state.assessments.find(function (a) { return a.id === o.aid; }); if (!A) return P.toast('Choose a test.'); if (!O.testItems(A).length) return P.toast('This test has no multiple-choice items to scan. Written/oral items are scored by typing.'); pages = PP.testPages(A, list); }
      else {
        if (!P.lessonsFor(o.level, o.subj).some(function (L) { return Number(L.day) >= o.from && Number(L.day) <= o.to; })) return P.toast('There are no ' + o.level + ' lessons for those days.');
        pages = PP.dailyPages(o.subj, o.level, o.from, o.to, list);
        if (o.hand) pages = PP.handouts(o.subj, o.level, o.from, o.to).concat(pages);
      }
      m.close(); O.print(pages, o.what === 'test' ? 'Answer sheets' : 'Daily quiz sheets');
    };
  };

  /* ---------- scan ---------- */
  var specFor = function (dec) {
    var st = raw(dec.lrn); if (!st) return { error: 'Learner with LRN ' + dec.lrn + ' is not in the learner list.' };
    var c = O.parseCode(dec.code);
    if (c.kind === 'test') {
      if (!c.A) return { error: 'The test on this sheet was not found (it may have been deleted).' };
      var items = O.testItems(c.A).slice(0, O.MAX_ITEMS);
      var nOpts = Math.min(5, Math.max(2, Math.max.apply(null, [2].concat(items.map(function (it) { return (it.opts || []).filter(function (o) { return String(o || '').trim(); }).length; })))));
      return { kind: 'test', st: st, A: c.A, items: items, nOpts: nOpts, lay: O.layout({ kind: 'test', n: items.length }) };
    }
    var lessons = O.dailyLessons(st, c.subj, c.level, c.startDay, c.nDays);
    return { kind: 'daily', st: st, c: c, lessons: lessons, nOpts: 4, lay: O.layout({ kind: 'daily', startDay: c.startDay, nDays: c.nDays }) };
  };
  PP.scanDialog = function () {
    var m = P.modal('📷 Scan paper answer sheets', '<p class="small" style="margin-top:0">Take a photo of each answer sheet from straight above (whole sheet in the picture, good light), or choose photos / scanned images (JPG or PNG). Each sheet finds its learner by itself from the ID code.</p>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><label class="btn">📷 Take a photo<input type="file" accept="image/*" capture="environment" hidden data-cam></label><label class="btn soft">🖼 Choose photos or scans<input type="file" accept="image/*" multiple hidden data-files></label><span class="grow"></span><button class="btn ok" id="saveall" disabled>Save all checked sheets</button></div>' +
      '<div id="scans" style="margin-top:12px"></div>', { wide: true, sticky: true });
    var list = P.$('#scans', m), cards = [];
    var run = function (files) {
      Array.from(files || []).reduce(function (pr, f) {
        return pr.then(function () {
          var box = document.createElement('div'); box.className = 'card scan-card'; box.innerHTML = '<div class="small muted">Reading ' + esc(f.name || 'photo') + '…</div>'; list.prepend(box);
          return O.loadImage(f).then(function (img) { return new Promise(function (r) { setTimeout(function () { r(O.read(img, specFor)); }, 30); }); })
            .then(function (res) { var c = card(box, res, f.name); if (c) cards.push(c); refresh(); })
            .catch(function (e) { box.innerHTML = '<b style="color:var(--bad)">' + esc(f.name || 'Photo') + ':</b> ' + esc(e.message); });
        });
      }, Promise.resolve());
    };
    P.$('[data-cam]', m).onchange = function (e) { run(e.target.files); e.target.value = ''; };
    P.$('[data-files]', m).onchange = function (e) { run(e.target.files); e.target.value = ''; };
    var refresh = function () { var n = cards.filter(function (c) { return !c.saved; }).length; var b = P.$('#saveall', m); b.disabled = !n; b.textContent = n ? 'Save all checked sheets (' + n + ')' : 'All saved'; };
    P.$('#saveall', m).onclick = function (e) {
      P.busy(e.target, true);
      cards.filter(function (c) { return !c.saved; }).reduce(function (pr, c) { return pr.then(function () { return c.save().catch(function () { }); }); }, Promise.resolve())
        .then(function () { P.busy(e.target, false); refresh(); P.loadDash(true); });
    };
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
  PP.visible = function () { return P.visibleStudents ? P.visibleStudents() : P.studs(); };
})();
