/* PEARL App v1.8 — Satisfaction survey: learners and teachers answer in the app, parents through a link.
   Surveys live in the settings (settings.surveys); answers in the SurveyResp sheet (one per person, a new answer replaces the old). */
(function () {
  'use strict';
  var P = window.P, esc = P.esc;
  var SV = P.Survey = {};
  var ROLES = { learner: 'Learners', teacher: 'Teachers', parent: 'Parents/guardians' };
  var SCALE = [[1, '😞', 'Strongly disagree'], [2, '🙁', 'Disagree'], [3, '😐', 'Not sure'], [4, '🙂', 'Agree'], [5, '😄', 'Strongly agree']];
  SV.ROLES = ROLES;

  SV.list = function () { return (P.state.settings.surveys || []).slice(); };
  SV.byId = function (id) { return SV.list().find(function (x) { return x.id === id; }); };
  SV.openFor = function (role) { return SV.list().filter(function (x) { return x.open && (x.audience || []).indexOf(role) >= 0; }); };
  SV.qsFor = function (sv, role) { return (sv.questions || []).filter(function (q) { return !q.for || !q.for.length || q.for.indexOf(role) >= 0; }); };
  SV.template = function () {
    var A = ['learner', 'teacher', 'parent'];
    return {
      id: 'SV-' + P.uid(), title: (P.state.settings.appName || 'PEARL') + ' Program & App Satisfaction Survey', open: false, anonymous: false, audience: A.slice(),
      intro: 'Please tell us honestly what you think. Your answers help us improve the program. It takes about 3 minutes.',
      questions: [
        { id: 'q1', type: 'rating', text: 'The program helps learners improve their reading.', for: A.slice() },
        { id: 'q2', type: 'rating', text: 'The daily lessons (news, words, quiz, writing, speaking) are interesting.', for: ['learner', 'teacher'] },
        { id: 'q3', type: 'rating', text: 'The app is easy to use.', for: ['learner', 'teacher'] },
        { id: 'q4', type: 'rating', text: 'The app works well on my phone, even without internet.', for: ['learner', 'teacher'] },
        { id: 'q5', type: 'rating', text: 'The checking tools and reports save me time.', for: ['teacher'] },
        { id: 'q6', type: 'rating', text: 'I see improvement in my child\'s reading.', for: ['parent'] },
        { id: 'q7', type: 'rating', text: 'Overall, I am satisfied with the program.', for: A.slice() },
        { id: 'q8', type: 'text', text: 'What do you like most about the program or the app?', for: A.slice() },
        { id: 'q9', type: 'text', text: 'What should we improve? Any comments or suggestions?', for: A.slice() }
      ]
    };
  };
  SV.parentLink = function (sv) { return location.origin + location.pathname.replace(/[^\/]*$/, '') + '?survey=' + encodeURIComponent(sv.id); };

  /* ---------- the form (shared by learners, teachers and parents) ---------- */
  SV.formHtml = function (sv, role, ans, extra) {
    ans = ans || {};
    return (sv.intro ? '<p class="small" style="margin-top:0">' + esc(sv.intro) + '</p>' : '') + (extra || '') +
      SV.qsFor(sv, role).map(function (q, i) {
        var h = '<div class="sv-q" data-q="' + esc(q.id) + '"><div class="sv-t"><b>' + (i + 1) + '.</b> ' + esc(q.text) + '</div>';
        if (q.type === 'rating') h += '<div class="sv-scale">' + SCALE.map(function (x) { return '<button type="button" class="' + (Number(ans[q.id]) === x[0] ? 'on' : '') + '" data-v="' + x[0] + '" aria-label="' + x[2] + '"><span class="e">' + x[1] + '</span><span class="l">' + x[2] + '</span></button>'; }).join('') + '</div>';
        else if (q.type === 'choice') h += '<div class="sv-choice">' + (q.opts || []).filter(Boolean).map(function (o) { return '<button type="button" class="' + (ans[q.id] === o ? 'on' : '') + '" data-v="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div>';
        else h += '<textarea class="in" data-tx maxlength="1500" placeholder="Type here (optional)…">' + esc(ans[q.id] || '') + '</textarea>';
        return h + '</div>';
      }).join('');
  };
  SV.bindForm = function (box, ans) {
    P.$$('.sv-q', box).forEach(function (qe) {
      var id = qe.dataset.q;
      P.$$('[data-v]', qe).forEach(function (b) { b.onclick = function () { ans[id] = isNaN(Number(b.dataset.v)) ? b.dataset.v : Number(b.dataset.v); P.$$('[data-v]', qe).forEach(function (x) { x.classList.toggle('on', x === b); }); qe.classList.remove('miss'); }; });
      var t = P.$('[data-tx]', qe); if (t) t.oninput = function () { ans[id] = t.value; };
    });
  };
  SV.missing = function (sv, role, ans, box) {
    var miss = SV.qsFor(sv, role).filter(function (q) { return q.type !== 'text' && (ans[q.id] == null || ans[q.id] === ''); });
    P.$$('.sv-q', box).forEach(function (qe) { qe.classList.toggle('miss', miss.some(function (q) { return q.id === qe.dataset.q; })); });
    if (miss.length) { var f = P.$('.sv-q.miss', box); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    return miss.length;
  };

  /* ---------- learners: a card on the home screen; answers are saved offline and sent later ---------- */
  function doneKey() { return 'surveys-done:' + (P.state.session || {}).lrn; }
  SV.learnerCard = function () {
    var open = SV.openFor('learner'); if (!open.length) return Promise.resolve('');
    return P.kvGet(doneKey()).then(function (d) {
      d = d || {}; var todo = open.filter(function (x) { return !d[x.id]; });
      if (!todo.length) return '';
      return '<div class="card sv-card" style="margin-top:12px"><div class="row" style="flex-wrap:nowrap"><div class="list-ic">' + P.icon('star', 20) + '</div><div class="grow"><b>' + esc(todo[0].title) + '</b><div class="small muted">Tell us what you think — about 3 minutes.</div></div><button class="btn sm" data-svans="' + esc(todo[0].id) + '">Answer</button></div></div>';
    });
  };
  SV.answerLearner = function (id) {
    var sv = SV.byId(id); if (!sv) return;
    var ans = {}, m = P.modal(P.icon('star', 18) + ' ' + esc(sv.title), '<div id="svf">' + SV.formHtml(sv, 'learner', ans) + '</div>', { wide: true, sticky: true, foot: '<button class="btn ghost" data-x>Later</button><button class="btn" id="svsend">Submit</button>' });
    var box = P.$('#svf', m); SV.bindForm(box, ans);
    P.$('#svsend', m).onclick = function (e) {
      if (SV.missing(sv, 'learner', ans, box)) return P.toast('Please answer the questions marked in red.');
      var s = P.state.session, rid = 'S' + P.uid();
      P.busy(e.target, true);
      P.queue('survey', { lrn: s.lrn, pinHash: s.pinHash, surveyId: sv.id, role: 'learner', answers: ans, id: rid, device: P.deviceId(), rec: { id: rid } }, [])
        .then(function () { return P.kvGet(doneKey()); }).then(function (d) { d = d || {}; d[sv.id] = new Date().toISOString(); return P.kvSet(doneKey(), d); })
        .then(function () { m.close(); P.toast('Thank you for your answers! 💗', 'ok'); P.sync({ silent: true }); P.rerender(); });
    };
  };

  /* ---------- teachers: answer in the Survey tab ---------- */
  SV.answerTeacher = function (sv, done) {
    var ans = {}, m = P.modal(P.icon('star', 18) + ' ' + esc(sv.title), '<div id="svf">' + SV.formHtml(sv, 'teacher', ans) + '</div>', { wide: true, sticky: true, foot: '<button class="btn ghost" data-x>Cancel</button><button class="btn" id="svsend">Submit</button>' });
    var box = P.$('#svf', m); SV.bindForm(box, ans);
    P.$('#svsend', m).onclick = function (e) {
      if (SV.missing(sv, 'teacher', ans, box)) return P.toast('Please answer the questions marked in red.');
      P.busy(e.target, true);
      P.api('submitSurvey', { surveyId: sv.id, role: 'teacher', answers: ans, id: 'S' + P.uid() }).then(function () {
        try { localStorage.setItem('pearl_sv_' + sv.id, '1'); } catch (x) { }
        m.close(); P.toast('Thank you! Your answers were saved.', 'ok'); if (done) done();
      }).catch(function (err) { P.busy(e.target, false); P.toast(err.network ? 'Sending the survey needs internet.' : err.message, 'bad'); });
    };
  };

  /* ---------- parents: a page that opens from a link, no log-in ---------- */
  P.views.publicSurvey = function (params) {
    var app = P.$('#app'), s = P.state.settings;
    var paint = function () {
      var sv = SV.byId(params.id);
      var head = '<div class="auth-top"><img src="' + esc(P.logo()) + '" alt=""><h2>' + esc(s.schoolName || '') + '</h2><p class="small">' + esc(s.appName) + ' — ' + esc(s.programFull) + '</p></div>';
      if (!sv) { app.innerHTML = head + '<div class="narrow"><div class="card center"><p>' + (P.state.online ? 'This survey was not found. Please check the link.' : 'Please connect to the internet to open the survey.') + '</p></div></div>'; return; }
      if (!sv.open || (sv.audience || []).indexOf('parent') < 0) { app.innerHTML = head + '<div class="narrow"><div class="card center"><h3 style="justify-content:center">' + esc(sv.title) + '</h3><p>This survey is closed. Thank you!</p></div></div>'; return; }
      var ans = {};
      app.innerHTML = head + '<div class="narrow"><div class="card"><h2 style="margin-top:0">' + esc(sv.title) + '</h2><div id="svf">' +
        SV.formHtml(sv, 'parent', ans, '<div class="grid g2"><div class="field"><label class="f">Your name (optional)</label><input class="in" id="pn" maxlength="80" placeholder="e.g. Maria Santos"></div><div class="field"><label class="f">Your child\'s name and section (optional)</label><input class="in" id="ps" maxlength="120" placeholder="e.g. Juan Santos, 11-HUMSS A"></div></div>') +
        '</div><button class="btn block lg" id="svsend" style="margin-top:12px">Submit</button></div>' + P.credit() + '</div>';
      var box = P.$('#svf'); SV.bindForm(box, ans);
      P.$('#svsend').onclick = function (e) {
        if (SV.missing(sv, 'parent', ans, box)) return P.toast('Please answer the questions marked in red.');
        P.busy(e.target, true);
        P.api('submitSurvey', { surveyId: sv.id, role: 'parent', answers: ans, id: 'S' + P.uid(), device: P.deviceId(), name: P.$('#pn').value, section: P.$('#ps').value }).then(function () {
          app.innerHTML = head + '<div class="narrow"><div class="card center"><div style="font-size:3rem">💗</div><h2 style="justify-content:center">Thank you!</h2><p>Your answers were received. Salamat po!</p></div></div>';
        }).catch(function (err) { P.busy(e.target, false); P.toast(err.network ? 'Please connect to the internet and try again.' : err.message, 'bad'); });
      };
    };
    if (SV.byId(params.id) || !P.apiUrl()) return paint();
    app.innerHTML = '<div class="narrow"><div class="card center"><p>Opening the survey…</p></div></div>';
    P.sync({ silent: true, force: true }).catch(function () { }).then(paint);
  };

  /* ---------- the Survey tab (teachers; the coordinator also creates surveys and sees results) ---------- */
  SV.tab = function (root, ctx) {
    var admin = ctx.isAdmin(), list = SV.list(), mine = SV.openFor('teacher');
    var done = function (id) { try { return localStorage.getItem('pearl_sv_' + id) === '1'; } catch (e) { return false; } };
    var h = '<p class="small muted" style="margin-top:0">Ask learners, teachers and parents what they think of the program and the app. Learners see the survey on their home screen, teachers here, and parents through a link you share (Messenger, Facebook, text).</p>';
    if (mine.length) h += '<div class="card" style="margin-bottom:12px"><h3 style="margin-top:0">' + P.icon('star', 18) + ' For you to answer</h3>' + mine.map(function (sv) { return '<div class="list-row"><span class="grow"><b>' + esc(sv.title) + '</b></span>' + (done(sv.id) ? '<span class="chip ok">Answered ✓</span><button class="btn ghost sm" data-ta="' + esc(sv.id) + '">Answer again</button>' : '<button class="btn sm" data-ta="' + esc(sv.id) + '">Answer</button>') + '</div>'; }).join('') + '</div>';
    if (admin) {
      h += '<div class="row between" style="margin-bottom:10px"><h3 style="margin:0">Surveys</h3><button class="btn sm" data-svnew>＋ New survey</button></div>';
      h += list.length ? list.map(function (sv) {
        return '<div class="card" style="margin-bottom:10px"><div class="row between" style="flex-wrap:wrap;gap:8px"><div><b>' + esc(sv.title) + '</b><div class="row" style="gap:6px;margin-top:4px">' + (sv.audience || []).map(function (r) { return '<span class="chip">' + esc(ROLES[r]) + '</span>'; }).join('') + (sv.anonymous ? '<span class="chip gray">anonymous</span>' : '') + '<span class="tiny muted">' + (sv.questions || []).length + ' questions</span></div></div>' +
          '<label class="check small"><input type="checkbox" data-svopen="' + esc(sv.id) + '" ' + (sv.open ? 'checked' : '') + '> Open (accepting answers)</label></div>' +
          '<div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap"><button class="btn sm" data-svres="' + esc(sv.id) + '">📊 Results</button><button class="btn soft sm" data-sved="' + esc(sv.id) + '">Edit</button>' + ((sv.audience || []).indexOf('parent') >= 0 ? '<button class="btn soft sm" data-svlink="' + esc(sv.id) + '">🔗 Link for parents</button>' : '') + '<button class="btn ghost sm" data-svdel="' + esc(sv.id) + '" style="color:var(--bad)">Delete</button></div></div>';
      }).join('') : '<div class="empty"><div class="e">⭐</div>No survey yet. Tap <b>＋ New survey</b> — it starts with a ready-made satisfaction survey you can edit.</div>';
    } else if (!mine.length) h += '<div class="empty"><div class="e">⭐</div>No survey for teachers right now.</div>';
    root.innerHTML = h;
    var save = function (arr, msg) { return P.api('saveSettings', { settings: { surveys: arr } }).then(function () { return P.pull(); }).then(function () { if (msg) P.toast(msg, 'ok'); SV.tab(root, ctx); }).catch(function (e) { P.toast(e.message, 'bad'); }); };
    P.$$('[data-ta]', root).forEach(function (b) { b.onclick = function () { SV.answerTeacher(SV.byId(b.dataset.ta), function () { SV.tab(root, ctx); }); }; });
    var nb = P.$('[data-svnew]', root); if (nb) nb.onclick = function () { SV.editor(SV.template(), true, function (sv) { save(SV.list().concat([sv]), 'Survey created ✓ Tick “Open” when you are ready.'); }); };
    P.$$('[data-sved]', root).forEach(function (b) { b.onclick = function () { SV.editor(JSON.parse(JSON.stringify(SV.byId(b.dataset.sved))), false, function (sv) { save(SV.list().map(function (x) { return x.id === sv.id ? sv : x; }), 'Survey saved ✓'); }); }; });
    P.$$('[data-svopen]', root).forEach(function (el) { el.onchange = function () { save(SV.list().map(function (x) { if (x.id === el.dataset.svopen) x.open = el.checked; return x; }), el.checked ? 'Survey is open ✓' : 'Survey closed'); }; });
    P.$$('[data-svdel]', root).forEach(function (b) { b.onclick = function () { P.confirm('Delete this survey? The answers already received stay in the Google Sheet (SurveyResp).', 'Delete', true).then(function (ok) { if (ok) save(SV.list().filter(function (x) { return x.id !== b.dataset.svdel; }), 'Deleted'); }); }; });
    P.$$('[data-svlink]', root).forEach(function (b) { b.onclick = function () {
      var sv = SV.byId(b.dataset.svlink), url = SV.parentLink(sv);
      var m = P.modal('Link for parents and guardians', '<p class="small">Share this link in your class group chats or on the school Facebook page. Parents open it on any phone, no log-in needed.' + (sv.open ? '' : ' <b style="color:var(--bad)">The survey is not open yet — tick “Open” first.</b>') + '</p><input class="in" readonly value="' + esc(url) + '" id="plink"><div class="row" style="margin-top:10px"><button class="btn" id="pcopy">Copy link</button></div><p class="tiny muted">Message idea: “Good day po! Please answer our short survey about the ' + esc(P.state.settings.appName) + ' reading program: ' + esc(url) + ' Salamat po!”</p>');
      P.$('#pcopy', m).onclick = function () { var i = P.$('#plink', m); i.select(); try { navigator.clipboard.writeText(url); } catch (e) { document.execCommand('copy'); } P.toast('Link copied ✓', 'ok'); };
    }; });
    P.$$('[data-svres]', root).forEach(function (b) { b.onclick = function () { SV.results(SV.byId(b.dataset.svres)); }; });
  };

  /* ---------- editor ---------- */
  SV.editor = function (sv, isNew, onSave) {
    var m = P.modal(isNew ? 'New survey' : 'Edit survey', '', { wide: true, sticky: true, foot: '<button class="btn ghost" data-x>Cancel</button><button class="btn" id="svsave">Save survey</button>' });
    var mb = P.$('.mb', m);
    var keep = function () {
      sv.title = P.$('[data-k=title]', mb).value; sv.intro = P.$('[data-k=intro]', mb).value; sv.anonymous = P.$('[data-k=anon]', mb).checked;
      sv.audience = P.$$('[data-aud]', mb).filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.aud; });
      P.$$('[data-qi]', mb).forEach(function (row) { var q = sv.questions[row.dataset.qi]; q.text = P.$('[data-qt]', row).value; q.type = P.$('[data-qy]', row).value; var o = P.$('[data-qo]', row); if (o) q.opts = o.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); q.for = P.$$('[data-qf]', row).filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.qf; }); });
    };
    var paint = function () {
      mb.innerHTML = '<div class="field"><label class="f">Title</label><input class="in" data-k="title" value="' + esc(sv.title) + '"></div>' +
        '<div class="field"><label class="f">Introduction</label><textarea class="in" data-k="intro" style="min-height:56px">' + esc(sv.intro || '') + '</textarea></div>' +
        '<div class="row" style="gap:14px;flex-wrap:wrap;margin-bottom:10px"><b class="small">Who answers?</b>' + Object.keys(ROLES).map(function (r) { return '<label class="check small"><input type="checkbox" data-aud="' + r + '" ' + ((sv.audience || []).indexOf(r) >= 0 ? 'checked' : '') + '> ' + esc(ROLES[r]) + '</label>'; }).join('') + '<label class="check small"><input type="checkbox" data-k="anon" ' + (sv.anonymous ? 'checked' : '') + '> Anonymous (hide names in the results)</label></div>' +
        (sv.questions || []).map(function (q, i) {
          return '<div class="item-edit" data-qi="' + i + '"><div class="row" style="flex-wrap:nowrap"><b class="small">' + (i + 1) + '.</b><input class="in grow" data-qt value="' + esc(q.text) + '" placeholder="Question"><select class="in" data-qy style="max-width:170px">' + [['rating', '1–5 rating'], ['choice', 'Choices'], ['text', 'Comment / text']].map(function (x) { return '<option value="' + x[0] + '" ' + (q.type === x[0] ? 'selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>' +
            '<button class="icon-btn" data-qup="' + i + '" title="Move up" aria-label="Move up">↑</button><button class="icon-btn" data-qdel="' + i + '" title="Remove" aria-label="Remove">🗑</button></div>' +
            (q.type === 'choice' ? '<textarea class="in" data-qo style="margin-top:6px;min-height:60px" placeholder="One choice per line">' + esc((q.opts || []).join('\n')) + '</textarea>' : '') +
            '<div class="row" style="gap:10px;margin-top:6px"><span class="tiny muted">Ask:</span>' + Object.keys(ROLES).map(function (r) { return '<label class="check small"><input type="checkbox" data-qf="' + r + '" ' + (!q.for || !q.for.length || q.for.indexOf(r) >= 0 ? 'checked' : '') + '> ' + esc(ROLES[r]) + '</label>'; }).join('') + '</div></div>';
        }).join('') + '<button class="btn soft sm" data-qadd>＋ Add a question</button>';
      P.$('[data-qadd]', mb).onclick = function () { keep(); sv.questions.push({ id: 'q' + P.uid(), type: 'rating', text: '', for: (sv.audience || []).slice() }); paint(); };
      P.$$('[data-qdel]', mb).forEach(function (b) { b.onclick = function () { keep(); sv.questions.splice(Number(b.dataset.qdel), 1); paint(); }; });
      P.$$('[data-qup]', mb).forEach(function (b) { b.onclick = function () { keep(); var i = Number(b.dataset.qup); if (i > 0) { var t = sv.questions[i - 1]; sv.questions[i - 1] = sv.questions[i]; sv.questions[i] = t; } paint(); }; });
      P.$$('[data-qy]', mb).forEach(function (el) { el.onchange = function () { keep(); paint(); }; });
    };
    paint();
    P.$('#svsave', m).onclick = function () {
      keep();
      if (!sv.title.trim()) return P.toast('Give the survey a title.');
      if (!sv.audience.length) return P.toast('Tick who will answer the survey.');
      sv.questions = sv.questions.filter(function (q) { return q.text.trim(); });
      if (!sv.questions.length) return P.toast('Add at least one question.');
      m.close(); onSave(sv);
    };
  };

  /* ---------- results ---------- */
  SV.summarize = function (sv, rows) {
    return (sv.questions || []).map(function (q) {
      var vals = rows.map(function (r) { return r.answers[q.id]; }).filter(function (v) { return v != null && v !== ''; });
      if (q.type === 'rating') { var n = vals.length, dist = [0, 0, 0, 0, 0]; vals.forEach(function (v) { dist[v - 1]++; }); return { q: q, n: n, avg: n ? P.sum(vals) / n : null, agree: n ? P.pct(dist[3] + dist[4], n) : 0, dist: dist }; }
      if (q.type === 'choice') { var c = {}; vals.forEach(function (v) { c[v] = (c[v] || 0) + 1; }); return { q: q, n: vals.length, counts: c }; }
      return { q: q, n: vals.length, texts: rows.filter(function (r) { return r.answers[q.id]; }).map(function (r) { return { r: r, t: r.answers[q.id] }; }) };
    });
  };
  SV.verdict = function (avg) { return avg == null ? '—' : avg >= 4.5 ? 'Very high' : avg >= 3.5 ? 'High' : avg >= 2.5 ? 'Moderate' : avg >= 1.5 ? 'Low' : 'Very low'; };
  SV.results = function (sv) {
    var m = P.modal('📊 ' + esc(sv.title), '<div id="svr"><div class="empty">Loading answers…</div></div>', { wide: true });
    var box = P.$('#svr', m), role = '';
    P.api('surveyResults', { surveyId: sv.id }).then(function (res) {
      var all = res.responses || [];
      var paint = function () {
        var rows = all.filter(function (r) { return !role || r.role === role; }), S2 = SV.summarize(sv, rows), cnt = P.groupBy(all, function (r) { return r.role; });
        box.innerHTML = '<div class="row between" style="flex-wrap:wrap;gap:8px;margin-bottom:10px"><div class="seg">' + [['', 'Everyone (' + all.length + ')']].concat(Object.keys(ROLES).map(function (r) { return [r, ROLES[r] + ' (' + ((cnt[r] || []).length) + ')']; })).map(function (x) { return '<button data-rf="' + x[0] + '" class="' + (role === x[0] ? 'on' : '') + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' +
          '<div class="row" style="gap:6px"><button class="btn soft sm" data-svcsv>⬇ CSV</button><button class="btn sm" data-svprint>🖨 Print report</button></div></div>' +
          (rows.length ? S2.map(function (x, i) {
            var h = '<div class="card flat" style="margin-bottom:8px"><div class="small"><b>' + (i + 1) + '. ' + esc(x.q.text) + '</b> <span class="muted">(' + x.n + ' answer' + (x.n === 1 ? '' : 's') + ')</span></div>';
            if (x.q.type === 'rating') h += '<div class="row" style="gap:12px;margin-top:6px;flex-wrap:wrap"><div class="sv-avg"><b>' + (x.avg == null ? '—' : x.avg.toFixed(2)) + '</b><span>of 5 · ' + SV.verdict(x.avg) + '</span></div><div class="grow" style="min-width:220px"><div class="sv-dist">' + x.dist.map(function (d, k) { return d ? '<i class="s' + (k + 1) + '" style="width:' + P.pct(d, x.n) + '%" title="' + SCALE[k][2] + ': ' + d + '">' + (P.pct(d, x.n) >= 8 ? P.pct(d, x.n) + '%' : '') + '</i>' : ''; }).join('') + '</div><div class="tiny muted" style="margin-top:4px">' + x.agree + '% agree or strongly agree</div></div></div>';
            else if (x.q.type === 'choice') h += '<div class="small" style="margin-top:6px">' + Object.keys(x.counts).map(function (k) { return esc(k) + ': <b>' + x.counts[k] + '</b> (' + P.pct(x.counts[k], x.n) + '%)'; }).join(' · ') + '</div>';
            else h += '<div class="sv-texts">' + (x.texts.length ? x.texts.map(function (t) { return '<div><span class="chip gray">' + esc((ROLES[t.r.role] || '').replace(/s$|s\/guardians$/, '')) + '</span> ' + esc(t.t) + (t.r.name ? ' <span class="tiny muted">— ' + esc(t.r.name) + (t.r.section ? ', ' + esc(t.r.section) : '') + '</span>' : '') + '</div>'; }).join('') : '<span class="small muted">No comments yet.</span>') + '</div>';
            return h + '</div>';
          }).join('') : '<div class="empty">No answers yet' + (role ? ' from ' + esc(ROLES[role].toLowerCase()) : '') + '.</div>');
        P.$$('[data-rf]', box).forEach(function (b) { b.onclick = function () { role = b.dataset.rf; paint(); }; });
        P.$('[data-svprint]', box).onclick = function () { P.Reports.open('survey', { sv: sv, rows: rows, role: role }); };
        P.$('[data-svcsv]', box).onclick = function () {
          var q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
          var lines = [['Answered at', 'Role', 'Name', 'Section'].concat(sv.questions.map(function (x, i) { return (i + 1) + '. ' + x.text; })).map(q).join(',')];
          rows.forEach(function (r) { lines.push([r.at, ROLES[r.role] || r.role, r.name, r.section].concat(sv.questions.map(function (x) { return r.answers[x.id]; })).map(q).join(',')); });
          P.download('survey-' + sv.id + '.csv', '﻿' + lines.join('\r\n'), 'text/csv');
        };
      };
      paint();
    }).catch(function (e) { box.innerHTML = '<div class="empty">' + esc(e.network ? 'The results need internet.' : e.message) + '</div>'; });
  };
})();
