/* PEARL App — printable reports with school letterhead */
(function () {
  'use strict';
  var P = window.P, esc = P.esc;
  var css = '.rp-ov{position:fixed;inset:0;z-index:80;background:#E9E4E8;overflow:auto}.rp-bar{position:sticky;top:0;background:#2B1B2E;color:#fff;display:flex;gap:8px;align-items:center;padding:8px 14px;z-index:2;flex-wrap:wrap}.rp-bar b{flex:1}.rp-bar select{color:#111;background:#fff}' +
    '.sheet{background:#fff;max-width:1100px;margin:16px auto;padding:28px 34px;box-shadow:0 4px 20px rgba(0,0,0,.15);color:#111;font-family:Arial,Helvetica,sans-serif;font-size:12px}' +
    '.lh{display:grid;grid-template-columns:90px 1fr 90px;align-items:center;text-align:center;border-bottom:2px solid #111;padding-bottom:8px;margin-bottom:10px}.lh img{width:78px;height:78px;object-fit:contain}.lh .l1{font-family:"Old English Text MT",Georgia,serif;font-size:13px}.lh .l2{font-family:"Old English Text MT",Georgia,serif;font-size:17px}.lh .l3{font-weight:700;font-size:12px;text-transform:uppercase}.lh .l4{font-weight:800;font-size:14px;text-transform:uppercase}.lh .l5{font-size:11px}' +
    '.rt{text-align:center;margin:8px 0 4px;font-size:15px;font-weight:800;text-transform:uppercase;font-family:Georgia,serif}.rs{text-align:center;font-size:11px;margin-bottom:10px}' +
    '.sheet table{border-collapse:collapse;width:100%;margin:6px 0 12px}.sheet th,.sheet td{border:1px solid #555;padding:3px 5px;font-size:10.5px;text-align:center}.sheet th{background:#F3E3EC}.sheet td.l{text-align:left}' +
    '.sheet h4{margin:12px 0 4px;font-size:12.5px;font-family:Georgia,serif}.sig{display:grid;grid-template-columns:repeat(3,1fr);gap:30px;margin-top:36px;font-size:11.5px}.sig .n{margin-top:34px;border-top:1px solid #111;padding-top:3px;font-weight:700;text-transform:uppercase;text-align:center}.sig .t{text-align:center}' +
    '.cB{background:#FDEBDC}.cI{background:#FFF5CC}.cA{background:#DDF5E8}.lgd span{display:inline-block;margin-right:12px}.lgd i{display:inline-block;width:12px;height:12px;vertical-align:middle;margin-right:4px;border:1px solid #999}' +
    '.cards{display:grid;grid-template-columns:1fr 1fr;gap:10px}.lc{border:1.5px dashed #999;border-radius:10px;padding:10px;display:flex;gap:10px;align-items:center;page-break-inside:avoid}.lc img{width:54px;height:54px}.lc b{font-size:13px}.ftr{font-size:9px;color:#666;text-align:center;margin-top:14px}' +
    '.cert{border:10px double #8E1A58;padding:26px 40px;text-align:center;font-family:Georgia,serif;position:relative;background:radial-gradient(circle at 50% 40%,#fff 0,#fff 55%,#FFF3F8 100%)}.cert .lh{border-bottom:0}.cert h1{font-size:34px;letter-spacing:.12em;color:#8E1A58;margin:10px 0 2px;font-family:Georgia,serif}.cert .sub{letter-spacing:.3em;text-transform:uppercase;font-size:12px;color:#555}.cert .nm{font-size:36px;font-weight:700;margin:18px 0 4px;border-bottom:1.5px solid #333;display:inline-block;padding:0 30px;font-family:Georgia,serif}.cert .aw{font-size:22px;color:#8E1A58;font-weight:700;margin:10px 0}.sheet .cert p{font-size:15px;line-height:1.65;max-width:680px;margin:10px auto;text-align:center}.cert .sig{grid-template-columns:1fr 1fr;max-width:640px;margin:44px auto 0;text-align:center}.cert .cbody{display:flex;flex-direction:column;align-items:center;margin:4px auto 0;max-width:720px}.cert .seal{width:70px;height:70px;border-radius:50%;margin:6px auto 0;background:radial-gradient(circle at 32% 28%,#fff 0,#FBF1F6 22%,#EBCFDF 58%,#C792AF 100%)}' +
    '.bar{height:9px;background:#EEE;border-radius:5px;overflow:hidden;min-width:70px}.bar i{display:block;height:100%}.sheet{-webkit-print-color-adjust:exact;print-color-adjust:exact}.bad{color:#B42318;font-weight:700}.good{color:#067647;font-weight:700}.ed{outline:1px dashed #C9A;min-height:18px;text-align:left}.kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:8px 0}.kpis div{border:1px solid #DDD;border-radius:8px;padding:6px;text-align:center}.kpis b{display:block;font-size:16px}.sheet .small{font-size:10.5px}.sheet p{margin:6px 0}.note2{font-size:10.5px;color:#444;background:#FAF6F8;border-left:3px solid #8E1A58;padding:6px 8px;margin:6px 0}' +
    '@media print{.ed{outline:0}body>*:not(.rp-ov){display:none!important}.rp-ov{position:static;background:#fff;overflow:visible}.rp-bar{display:none}.sheet{box-shadow:none;margin:0;max-width:none;padding:0}@page{margin:12mm}}';
  var styled = false;
  function S() { return P.state.settings; }

  function letterhead(title, sub, noSubj) {
    var s = S();
    return '<div class="lh"><div>' + (s.depedSeal ? '<img src="' + esc(s.depedSeal) + '">' : '') + '</div><div><div class="l1">Republic of the Philippines</div><div class="l2">Department of Education</div><div class="l3">' + esc(s.region) + '</div><div class="l3">' + esc(s.division) + '</div><div class="l4">' + esc(s.schoolName) + '</div><div class="l5">' + esc(s.schoolAddress) + '</div></div><div>' + (s.schoolLogo ? '<img src="' + esc(s.schoolLogo) + '">' : '<img src="' + esc(P.logo()) + '">') + '</div></div>' +
      '<div class="rt">' + esc(title) + '</div><div class="rs">' + esc(s.appName) + ' — ' + esc(s.programFull) + (P.hasFil() && !noSubj ? ' · <b>' + esc(P.subjName(P.subjNow())) + '</b>' : '') + '<br>School Year ' + esc(s.schoolYear) + (s.schoolId ? ' · School ID ' + esc(s.schoolId) : '') + (sub ? ' · ' + sub : '') + ' · Generated ' + esc(P.fmtDate(new Date().toISOString(), true)) + '</div>';
  }
  function signatures() {
    var s = S(), u = (P.state.session || {}).user || {};
    return '<div class="sig"><div><div>Prepared by:</div><div class="n">' + esc(u.name || '') + '</div><div class="t">Teacher</div></div><div><div>Checked by:</div><div class="n">' + esc(s.coordinator || '') + '</div><div class="t">' + esc(s.coordinatorTitle) + '</div></div><div><div>Noted by:</div><div class="n">' + esc(s.principal || '') + '</div><div class="t">' + esc(s.principalTitle) + '</div></div></div>' +
      '<div class="ftr">Generated by the ' + esc(s.appName) + ' App · developed by ' + esc(P.DEV) + ', Samal Senior High School</div>';
  }
  function show(title, html, tools) {
    if (!styled) { var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); styled = true; }
    var ov = document.createElement('div'); ov.className = 'rp-ov';
    ov.innerHTML = '<div class="rp-bar"><b>' + esc(title) + '</b>' + (tools || '') + '<button class="btn sm gold" data-p>🖨 Print / Save PDF</button><button class="btn sm ghost" data-c>Close</button></div><div class="sheet">' + html + '</div>';
    document.body.appendChild(ov);
    ov.querySelector('[data-p]').onclick = function () { window.print(); };
    ov.querySelector('[data-c]').onclick = function () { ov.remove(); };
    return ov;
  }
  function subFor(o) { return [o.section ? 'Section: ' + esc(o.section) : 'All sections', o.level ? 'Level: ' + esc(o.level) : ''].filter(Boolean).join(' · '); }
  function students(o) { return P.sortBy(P.tFiltered().filter(function (s) { return (!o.section || s.section === o.section) && (!o.level || s.level === o.level); }), function (s) { return (s.section || '') + '|' + P.LEVELS.indexOf(s.level) + '|' + P.name(s); }); }
  function lvCls(l) { return 'c' + String(l || 'B').charAt(0); }
  function legend() { return '<div class="lgd small"><span><i class="cB"></i>Beginner (Orange)</span><span><i class="cI"></i>Intermediate (Yellow)</span><span><i class="cA"></i>Advanced (Green)</span></div>'; }

  var R = {};
  R.progress = function (o, audioOnly) {
    var st = students(o), by = P.tIndex(), w = Number(o.week) || 0, total = Number(S().totalDays) || 40;
    var days = w ? [1, 2, 3, 4, 5].map(function (i) { return (w - 1) * 5 + i; }) : Array.from({ length: total }, function (_, i) { return i + 1; });
    var h = letterhead(audioOnly ? 'Daily Audio Recording Tracker' : 'Progress Chart — Daily Comprehension Quiz Tracker', subFor(o) + (w ? ' · Week ' + w : ' · Days 1–' + total)) + legend();
    var secs = P.groupBy(st, function (s) { return s.section || '—'; });
    Object.keys(secs).sort().forEach(function (sec) {
      h += '<h4>' + esc(sec) + '</h4><table><tr><th>#</th><th>Learner</th><th>Level</th>' + days.map(function (d) { return '<th>' + (w ? 'Day ' : '') + d + '</th>'; }).join('') + '<th>Done</th>' + (audioOnly ? '' : '<th>Avg</th>') + '</tr>';
      secs[sec].forEach(function (s, i) {
        var m = {}; (by[s.lrn] || []).forEach(function (r) { m[r.day] = r; }); var x = P.studentStats(s, by[s.lrn]);
        h += '<tr><td>' + (i + 1) + '</td><td class="l">' + esc(P.name(s)) + '</td><td class="' + lvCls(s.level) + '">' + esc(s.level.charAt(0)) + '</td>' + days.map(function (d) {
          var r = m[d]; if (!r) return '<td></td>';
          if (audioOnly) return '<td class="' + lvCls(r.level) + '">' + (r.audioStatus === 'recorded' ? '✓' : r.audioStatus === 'live' ? 'L' : '') + '</td>';
          return '<td class="' + lvCls(r.level) + '">' + esc(r.score) + (w ? '/' + esc(r.total) : '') + '</td>';
        }).join('') + '<td>' + (audioOnly ? x.audio + x.live : x.doneDays) + '</td>' + (audioOnly ? '' : '<td>' + (x.avg != null ? x.avg + '%' : '') + '</td>') + '</tr>';
      });
      h += '</table>';
    });
    if (audioOnly) h += '<p class="small">✓ = audio recording submitted · L = read aloud live in class (no phone)</p>';
    return h + signatures();
  };
  R.audio = function (o) { return R.progress(o, true); };
  R.sections = function (o) {
    var st = students(o), by = P.tIndex(), Rd = Number(S().releasedDay) || 40, secs = P.groupBy(st, function (s) { return s.section || '—'; });
    var h = letterhead('PEARL Completion Summary by Section', subFor(o) + ' · Days 1–' + Rd + ' released');
    h += '<table><tr><th>Section</th><th>Learners</th><th>Beginner</th><th>Intermediate</th><th>Advanced</th><th>Tasks done</th><th>Completion %</th><th>Avg quiz %</th><th>Written</th><th>Audio</th><th>Live reading</th></tr>';
    var tot = { n: 0, b: 0, i: 0, a: 0, d: 0, w: 0, au: 0, l: 0, q: [] };
    Object.keys(secs).sort().forEach(function (k) {
      var a = secs[k], xs = a.map(function (s) { return P.studentStats(s, by[s.lrn]); }), d = P.sum(xs.map(function (x) { return x.doneDays; })), q = xs.filter(function (x) { return x.avg != null; }).map(function (x) { return x.avg; });
      var c = function (l) { return a.filter(function (s) { return s.level === l; }).length; };
      tot.n += a.length; tot.b += c('Beginner'); tot.i += c('Intermediate'); tot.a += c('Advanced'); tot.d += d; tot.w += P.sum(xs.map(function (x) { return x.written; })); tot.au += P.sum(xs.map(function (x) { return x.audio; })); tot.l += P.sum(xs.map(function (x) { return x.live; })); tot.q = tot.q.concat(q);
      h += '<tr><td class="l">' + esc(k) + '</td><td>' + a.length + '</td><td>' + c('Beginner') + '</td><td>' + c('Intermediate') + '</td><td>' + c('Advanced') + '</td><td>' + d + '</td><td>' + P.pct(d, a.length * Rd) + '%</td><td>' + (q.length ? Math.round(P.avg(q)) + '%' : '—') + '</td><td>' + P.sum(xs.map(function (x) { return x.written; })) + '</td><td>' + P.sum(xs.map(function (x) { return x.audio; })) + '</td><td>' + P.sum(xs.map(function (x) { return x.live; })) + '</td></tr>';
    });
    h += '<tr style="font-weight:700"><td class="l">TOTAL</td><td>' + tot.n + '</td><td>' + tot.b + '</td><td>' + tot.i + '</td><td>' + tot.a + '</td><td>' + tot.d + '</td><td>' + P.pct(tot.d, tot.n * Rd) + '%</td><td>' + (tot.q.length ? Math.round(P.avg(tot.q)) + '%' : '—') + '</td><td>' + tot.w + '</td><td>' + tot.au + '</td><td>' + tot.l + '</td></tr></table>';
    return h + signatures();
  };
  R.watch = function (o) {
    var s = S(), st = students(o), ok = {}; st.forEach(function (x) { ok[x.lrn] = x; });
    var recs = (P.T.dash.daily || []).filter(function (r) { return ok[r.lrn]; });
    var byDay = P.groupBy(recs, function (r) { return r.day; }), count = {}, firsts = {};
    var h = letterhead(s.watchName + ' Report — First to Submit', esc(s.watchFull) + ' · ' + subFor(o));
    h += '<h4>Top 3 finishers per day</h4><table><tr><th>Day</th><th>1st</th><th>2nd</th><th>3rd</th></tr>';
    Object.keys(byDay).sort(function (a, b) { return a - b; }).forEach(function (d) {
      var top = P.sortBy(byDay[d], function (r) { return r.completedAt; }).slice(0, 3);
      top.forEach(function (r, i) { count[r.lrn] = (count[r.lrn] || 0) + 1; if (!i) firsts[r.lrn] = (firsts[r.lrn] || 0) + 1; });
      h += '<tr><td>Day ' + d + '</td>' + [0, 1, 2].map(function (i) { var r = top[i]; return '<td class="l">' + (r ? esc(P.name(ok[r.lrn])) + ' <span style="color:#666">(' + esc(ok[r.lrn].section) + ', ' + esc(P.fmtDate(r.completedAt, true)) + ')' + (P.flagTime(r) ? ' ⚠' : '') + '</span>' : '') + '</td>'; }).join('') + '</tr>';
    });
    h += '</table><h4>Most consistent early finishers</h4><table><tr><th>Rank</th><th>Learner</th><th>Section</th><th>Level</th><th>Times in Top 3</th><th>Times 1st</th></tr>' +
      P.sortBy(Object.keys(count), function (l) { return -(count[l] * 10 + (firsts[l] || 0)); }).slice(0, 20).map(function (l, i) { var x = ok[l]; return '<tr><td>' + (i + 1) + '</td><td class="l">' + esc(P.name(x)) + '</td><td>' + esc(x.section) + '</td><td class="' + lvCls(x.level) + '">' + esc(x.level) + '</td><td>' + count[l] + '</td><td>' + (firsts[l] || 0) + '</td></tr>'; }).join('') + '</table>' +
      '<p class="small">Times are taken from the learner\'s device when the task was finished (works offline). ⚠ = the device clock looked wrong; please verify.</p>';
    return h + signatures();
  };
  R.improved = function (o) {
    var st = students(o), by = P.tIndex();
    var tbl = function (arr, a, b) { return arr.length ? '<table><tr><th>Rank</th><th>Learner</th><th>Section</th><th>Level</th><th>' + a + '</th><th>' + b + '</th><th>Gain</th></tr>' + arr.slice(0, 25).map(function (x, i) { return '<tr><td>' + (i + 1) + '</td><td class="l">' + esc(P.name(x.s)) + '</td><td>' + esc(x.s.section) + '</td><td class="' + lvCls(x.s.level) + '">' + esc(x.s.level) + '</td><td>' + x.a + '%</td><td>' + x.b + '%</td><td><b>' + (x.gain > 0 ? '+' : '') + x.gain + '%</b></td></tr>'; }).join('') + '</table>' : '<p class="small">Not enough data yet.</p>'; };
    return letterhead('Most Improved Learners', subFor(o)) + '<h4>A. Pre-test → Post-test</h4>' + tbl(P.improved(st, by, 'prepost'), 'Pre-test', 'Post-test') + '<h4>B. Daily quiz trend (first 5 vs. latest 5 quizzes)</h4>' + tbl(P.improved(st, by, 'trend'), 'First 5', 'Latest 5') + signatures();
  };
  R.points = function (o) {
    var st = students(o), by = P.tIndex(), s = S(), pts = s.points || {}, tot = Number(s.totalDays) || 40;
    var res = P.groupBy((P.T.dash.results || []).filter(function (r) { return r.type === 'monthly'; }), function (r) { return r.lrn; });
    var h = letterhead('Points Summary', subFor(o)) + '<p class="small">Written tasks: ' + pts.written + ' pts for ' + tot + ' days · Audio tasks: ' + pts.audio + ' pts for ' + tot + ' days · Monthly assessments: ' + pts.monthly + ' pts (average score)</p>';
    var secs = P.groupBy(st, function (x) { return x.section || '—'; });
    Object.keys(secs).sort().forEach(function (k) {
      h += '<h4>' + esc(k) + '</h4><table><tr><th>#</th><th>Learner</th><th>Level</th><th>Written days</th><th>Written pts</th><th>Audio days</th><th>Audio pts</th><th>Monthly pts</th><th>Total</th></tr>';
      secs[k].forEach(function (x, i) {
        var a = P.studentStats(x, by[x.lrn]), wp = Math.round(Math.min(1, a.written / tot) * pts.written * 10) / 10, au = a.audio + a.live, ap = Math.round(Math.min(1, au / tot) * pts.audio * 10) / 10;
        var mr = res[x.lrn] || [], mp = mr.length ? Math.round(P.avg(mr.map(function (r) { var A = P.state.assessments.find(function (q) { return q.id === r.assessmentId; }); return P.resultPct(r, A).pct; })) / 100 * pts.monthly * 10) / 10 : 0;
        h += '<tr><td>' + (i + 1) + '</td><td class="l">' + esc(P.name(x)) + '</td><td class="' + lvCls(x.level) + '">' + esc(x.level.charAt(0)) + '</td><td>' + a.written + '</td><td>' + wp + '</td><td>' + au + '</td><td>' + ap + '</td><td>' + mp + '</td><td><b>' + Math.round((wp + ap + mp) * 10) / 10 + '</b></td></tr>';
      });
      h += '</table>';
    });
    return h + signatures();
  };
  R.literacy = function (o) {
    var mode = o.mode || 'current', st = students(o), bands = S().placement || { Intermediate: 50, Advanced: 80 };
    var lvOf = function (s) {
      if (mode === 'current') return s.level;
      var r = P.sortBy((P.T.dash.results || []).filter(function (x) { return x.lrn === s.lrn && x.type === mode; }), function (x) { return x.completedAt; })[0];
      if (!r) return null; var A = P.state.assessments.find(function (a) { return a.id === r.assessmentId; }), pc = P.resultPct(r, A).pct;
      return P.interp(pc).level || 'Beginner';
    };
    var al = S().levelAlias || {};
    var h = letterhead('Class Literacy Assessment Summary', subFor(o) + ' · Basis: ' + ({ current: 'current reading levels', pre: 'Pre-test (BoSY)', post: 'Post-test' }[mode]));
    h += '<table><tr><th rowspan="2">Section</th>' + P.LEVELS.map(function (l) { return '<th colspan="3" class="' + lvCls(l) + '">' + esc(al[l] || l) + ' / ' + l + '</th>'; }).join('') + '<th colspan="3">Total</th><th rowspan="2">Not assessed</th></tr><tr>' + P.LEVELS.concat(['T']).map(function () { return '<th>M</th><th>F</th><th>T</th>'; }).join('') + '</tr>';
    var secs = P.groupBy(st, function (s) { return s.section || '—'; }), G = {};
    Object.keys(secs).sort().forEach(function (k) {
      var row = '<tr><td class="l">' + esc(k) + '</td>', none = 0, tm = 0, tf = 0;
      P.LEVELS.forEach(function (l) {
        var m = 0, f = 0; secs[k].forEach(function (s) { var lv = lvOf(s); if (lv === l) { if (s.sex === 'F') f++; else m++; } });
        tm += m; tf += f; G[l + 'm'] = (G[l + 'm'] || 0) + m; G[l + 'f'] = (G[l + 'f'] || 0) + f;
        row += '<td>' + m + '</td><td>' + f + '</td><td><b>' + (m + f) + '</b></td>';
      });
      secs[k].forEach(function (s) { if (!lvOf(s)) none++; }); G.none = (G.none || 0) + none;
      h += row + '<td>' + tm + '</td><td>' + tf + '</td><td><b>' + (tm + tf) + '</b></td><td>' + none + '</td></tr>';
    });
    var gm = 0, gf = 0;
    h += '<tr style="font-weight:700"><td class="l">TOTAL</td>' + P.LEVELS.map(function (l) { gm += G[l + 'm'] || 0; gf += G[l + 'f'] || 0; return '<td>' + (G[l + 'm'] || 0) + '</td><td>' + (G[l + 'f'] || 0) + '</td><td>' + ((G[l + 'm'] || 0) + (G[l + 'f'] || 0)) + '</td>'; }).join('') + '<td>' + gm + '</td><td>' + gf + '</td><td>' + (gm + gf) + '</td><td>' + (G.none || 0) + '</td></tr></table>';
    var tot = gm + gf;
    h += '<p class="small">' + P.LEVELS.map(function (l) { var n = (G[l + 'm'] || 0) + (G[l + 'f'] || 0); return esc(al[l] || l) + ': <b>' + n + '</b> (' + P.pct(n, tot) + '%)'; }).join(' · ') + (mode !== 'current' ? '<br>Levels from the Percentage Score using the ' + (P.interpCfg().mode === 'custom' ? 'customized' : 'PEARL standard') + ' interpretation: ' + interpText() : '') + '</p>';
    return h + signatures();
  };
  R.releveling = function (o) {
    var ok = {}; students(o).forEach(function (s) { ok[s.lrn] = s; });
    var rows = (P.T.dash.levelHistory || []).filter(function (r) { return ok[r[1]]; });
    var h = letterhead('Releveling Report', subFor(o)) + '<table><tr><th>Date</th><th>Learner</th><th>Section</th><th>From</th><th>To</th><th>Reason</th><th>By</th></tr>' +
      P.sortBy(rows, function (r) { return r[0]; }).map(function (r) { var s = ok[r[1]]; return '<tr><td>' + esc(P.fmtDate(r[0])) + '</td><td class="l">' + esc(P.name(s)) + '</td><td>' + esc(s.section) + '</td><td class="' + lvCls(r[2]) + '">' + esc(r[2]) + '</td><td class="' + lvCls(r[3]) + '">' + esc(r[3]) + '</td><td class="l">' + esc(r[4]) + '</td><td>' + esc(r[5]) + '</td></tr>'; }).join('') + '</table>';
    var up = rows.filter(function (r) { return P.LEVELS.indexOf(r[3]) > P.LEVELS.indexOf(r[2]); }).length;
    return h + '<p class="small"><b>' + up + '</b> level-up movement(s) recorded.</p>' + signatures();
  };
  /* v1.7: releveling exam results — who moves up, who stays, who has not taken it */
  R.relevelResults = function (o) {
    var A = o.A, rr = o.rr, st = o.stats, pass = Number(A.passPct) || 75;
    var to = A.toLevel || 'the next level', from = A.fromLevel || '';
    var LBL = { moved: 'Moved to ' + to, toMove: 'Passed — to be moved', restarted: 'Retained · restarted Day 1', below: 'Did not pass', pending: 'Not yet checked' };
    var bySec = {};
    var add = function (sec, k) { var b = bySec[sec] = bySec[sec] || { eligible: 0, took: 0, passed: 0, up: 0, below: 0, pending: 0, notYet: 0 }; b[k]++; };
    rr.data.forEach(function (x) { var sec = x.s.section || '—'; add(sec, 'eligible'); add(sec, 'took'); if (x.status === 'pending') add(sec, 'pending'); else if (x.status === 'moved' || x.status === 'toMove') { add(sec, 'passed'); add(sec, 'up'); } else add(sec, 'below'); });
    rr.notYet.forEach(function (s) { add(s.section || '—', 'eligible'); add(s.section || '—', 'notYet'); });
    var secs = Object.keys(bySec).sort();
    var tot = { eligible: 0, took: 0, passed: 0, up: 0, below: 0, pending: 0, notYet: 0 }; secs.forEach(function (k) { Object.keys(tot).forEach(function (f) { tot[f] += bySec[k][f]; }); });
    var row = function (name, b, bold) { var chk = b.took - b.pending; return '<tr' + (bold ? ' style="font-weight:700;background:#FBF3F7"' : '') + '><td class="l">' + esc(name) + '</td><td>' + b.eligible + '</td><td>' + b.took + '</td><td>' + P.pct(b.took, b.eligible) + '%</td><td>' + b.passed + '</td><td>' + P.pct(b.passed, chk) + '%</td><td class="good">' + b.up + '</td><td>' + P.pct(b.up, b.eligible) + '%</td><td>' + b.below + '</td><td>' + b.pending + '</td><td class="' + (b.notYet ? 'bad' : '') + '">' + b.notYet + '</td><td>' + P.pct(b.notYet, b.eligible) + '%</td></tr>'; };
    var h = letterhead('Releveling Exam Results', esc(A.title) + (String(A.title).indexOf(to) >= 0 ? '' : ' · ' + esc(from) + ' → ' + esc(to)) + ' · Passing ' + pass + '%' + (o.section ? ' · Section: ' + esc(o.section) : ''));
    h += '<h4>A. Summary</h4><table><tr><th>Learners who should take it</th><th>Took the exam</th><th>Passed</th><th>Move up to ' + esc(to) + '</th><th>Did not pass</th><th>Not yet checked</th><th>Did not take</th></tr><tr style="font-size:13px"><td><b>' + st.eligible + '</b></td><td><b>' + st.took + '</b> (' + st.tookPct + '%)</td><td><b>' + st.passed + '</b> (' + st.passPct + '% of checked)</td><td class="good">' + (st.moved + st.toMove) + ' (' + st.movedPct + '% of eligible)' + (st.toMove ? '<br><span style="font-size:10px">' + st.moved + ' moved · ' + st.toMove + ' not yet applied</span>' : '') + '</td><td>' + st.below + (st.restarted ? '<br><span style="font-size:10px">' + st.restarted + ' restarted Day 1</span>' : '') + '</td><td>' + st.pending + '</td><td class="' + (st.notYet ? 'bad' : '') + '">' + st.notYet + ' (' + st.notYetPct + '%)</td></tr></table>';
    h += '<h4>B. Per section</h4><table><tr><th>Section</th><th>Eligible</th><th>Took</th><th>% took</th><th>Passed</th><th>% passed</th><th>Move up</th><th>% move up</th><th>Did not pass</th><th>To check</th><th>Did not take</th><th>% did not take</th></tr>' + secs.map(function (k) { return row(k, bySec[k]); }).join('') + (secs.length > 1 ? row('TOTAL', tot, true) : '') + '</table>';
    var list = function (title, arr, cols, fn) { return '<h4>' + title + ' (' + arr.length + ')</h4>' + (arr.length ? '<table><tr><th>#</th>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr>' + arr.map(function (x, i) { return '<tr><td>' + (i + 1) + '</td>' + fn(x) + '</tr>'; }).join('') + '</table>' : '<p class="small">None.</p>'); };
    var flagTxt = function (x) { return String(x.r.flags || '').split(',').filter(function (f) { return /left-app|exit-tries|auto-submitted|late/.test(f); }).map(function (f) { var k = f.split(':'); return ({ 'left-app': 'left the app', 'exit-tries': 'tried to exit', 'auto-submitted': 'auto-submitted', late: 'late' }[k[0]] || k[0]) + (k[1] ? ' ×' + k[1] : ''); }).join(', '); };
    var up = rr.data.filter(function (x) { return x.status === 'moved' || x.status === 'toMove'; }), down = rr.data.filter(function (x) { return x.status === 'below' || x.status === 'restarted'; }), pend = rr.data.filter(function (x) { return x.status === 'pending'; });
    h += list('C. Passers who move up to ' + esc(to), up, ['Learner', 'Section', 'Sex', 'Score', '%', 'Status'], function (x) { return '<td class="l">' + esc(P.name(x.s)) + '</td><td>' + esc(x.s.section) + '</td><td>' + esc(x.s.sex || '') + '</td><td>' + x.rp.score + '/' + x.rp.total + '</td><td>' + x.rp.pct + '%</td><td class="good">' + esc(LBL[x.status]) + '</td>'; });
    h += list('D. Did not pass — stay in ' + esc(from) + ' and restart from Day 1', down, ['Learner', 'Section', 'Sex', 'Score', '%', 'Status', 'Notes'], function (x) { return '<td class="l">' + esc(P.name(x.s)) + '</td><td>' + esc(x.s.section) + '</td><td>' + esc(x.s.sex || '') + '</td><td>' + x.rp.score + '/' + x.rp.total + '</td><td>' + x.rp.pct + '%</td><td>' + esc(LBL[x.status]) + '</td><td class="l">' + esc(flagTxt(x)) + '</td>'; });
    if (pend.length) h += list('E. Not yet checked (written/oral items)', pend, ['Learner', 'Section', 'Auto score'], function (x) { return '<td class="l">' + esc(P.name(x.s)) + '</td><td>' + esc(x.s.section) + '</td><td>' + esc(x.r.autoScore) + '/' + esc(x.r.autoTotal) + '</td>'; });
    h += list((pend.length ? 'F' : 'E') + '. Did not take the exam', P.sortBy(rr.notYet, function (s) { return s.section + P.name(s); }), ['Learner', 'Section', 'Sex', 'Level', 'Phone registered', 'Note'], function (s) { return '<td class="l">' + esc(P.name(s)) + '</td><td>' + esc(s.section) + '</td><td>' + esc(s.sex || '') + '</td><td class="' + lvCls(s.level) + '">' + esc(s.level) + '</td><td>' + (s.device ? 'Yes' : '<span class="bad">No</span>') + '</td><td class="l">' + (P.retestGrant(A, s) ? 'Retest allowed' : '') + '</td>'; });
    o.csvName = 'releveling-results-' + String(A.title).replace(/[^\w]+/g, '-').toLowerCase() + '.csv';
    o.csv = function () {
      var q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var lines = [['Learner', 'LRN', 'Section', 'Sex', 'Level at test', 'Score', 'Total', 'Percent', 'Result', 'Flags'].join(',')];
      rr.data.forEach(function (x) { lines.push([P.name(x.s), x.s.lrn, x.s.section, x.s.sex || '', x.r.level || x.s.level, x.rp.score, x.rp.total, x.rp.pct, LBL[x.status] || '', flagTxt(x)].map(q).join(',')); });
      rr.notYet.forEach(function (s) { lines.push([P.name(s), s.lrn, s.section, s.sex || '', s.level, '', '', '', 'Did not take', P.retestGrant(A, s) ? 'Retest allowed' : ''].map(q).join(',')); });
      return '\ufeff' + lines.join('\r\n'); // BOM so Excel shows ñ and other letters correctly
    };
    return h + signatures();
  };
  /* v1.8: satisfaction survey report */
  R.survey = function (o) {
    var sv = o.sv, rows = o.rows, SV = P.Survey, S2 = SV.summarize(sv, rows), byRole = P.groupBy(rows, function (r) { return r.role; });
    var h = letterhead('Satisfaction Survey Results', esc(sv.title) + (o.role ? ' · ' + esc(SV.ROLES[o.role]) : ' · All respondents'), true);
    h += '<h4>A. Respondents</h4><table><tr>' + Object.keys(SV.ROLES).map(function (r) { return '<th>' + esc(SV.ROLES[r]) + '</th>'; }).join('') + '<th>Total</th></tr><tr>' + Object.keys(SV.ROLES).map(function (r) { return '<td>' + ((byRole[r] || []).length) + '</td>'; }).join('') + '<td><b>' + rows.length + '</b></td></tr></table>';
    var rat = S2.filter(function (x) { return x.q.type === 'rating'; });
    if (rat.length) h += '<h4>B. Ratings (1 = Strongly disagree … 5 = Strongly agree)</h4><table><tr><th class="l">Statement</th><th>N</th><th>SD</th><th>D</th><th>NS</th><th>A</th><th>SA</th><th>Mean</th><th>% agree</th><th>Interpretation</th></tr>' +
      rat.map(function (x, i) { return '<tr><td class="l">' + (i + 1) + '. ' + esc(x.q.text) + '</td><td>' + x.n + '</td>' + x.dist.map(function (d) { return '<td>' + d + '</td>'; }).join('') + '<td><b>' + (x.avg == null ? '—' : x.avg.toFixed(2)) + '</b></td><td>' + x.agree + '%</td><td>' + SV.verdict(x.avg) + '</td></tr>'; }).join('') +
      (function () { var all = rat.filter(function (x) { return x.avg != null; }); var g = all.length ? P.sum(all.map(function (x) { return x.avg; })) / all.length : null; return '<tr style="font-weight:700;background:#FBF3F7"><td class="l">Overall (average of the statements)</td><td colspan="6"></td><td>' + (g == null ? '—' : g.toFixed(2)) + '</td><td></td><td>' + SV.verdict(g) + '</td></tr>'; })() + '</table>' +
      '<p class="small">Interpretation of the mean: 4.50–5.00 Very high · 3.50–4.49 High · 2.50–3.49 Moderate · 1.50–2.49 Low · 1.00–1.49 Very low.</p>';
    S2.filter(function (x) { return x.q.type === 'choice'; }).forEach(function (x) { h += '<h4>' + esc(x.q.text) + '</h4><table><tr><th class="l">Answer</th><th>Count</th><th>%</th></tr>' + Object.keys(x.counts).map(function (k) { return '<tr><td class="l">' + esc(k) + '</td><td>' + x.counts[k] + '</td><td>' + P.pct(x.counts[k], x.n) + '%</td></tr>'; }).join('') + '</table>'; });
    S2.filter(function (x) { return x.q.type === 'text'; }).forEach(function (x, i) { h += '<h4>' + String.fromCharCode(67 + i) + '. ' + esc(x.q.text) + ' (' + x.texts.length + ')</h4>' + (x.texts.length ? '<table><tr><th>#</th><th>Respondent</th><th class="l">Comment / suggestion</th></tr>' + x.texts.map(function (t, k) { return '<tr><td>' + (k + 1) + '</td><td>' + esc((SV.ROLES[t.r.role] || '').replace(/s\/guardians$|s$/, '')) + (t.r.section ? '<br><span style="font-size:9px">' + esc(t.r.section) + '</span>' : '') + '</td><td class="l">' + esc(t.t) + '</td></tr>'; }).join('') + '</table>' : '<p class="small">None.</p>'); });
    return h + signatures();
  };
  R.cards = function (o) {
    var s = S(), link = location.origin + location.pathname;
    return '<div class="cards">' + (o.list || []).map(function (x) { return '<div class="lc"><img src="' + esc(P.logo()) + '"><div><b>' + esc(P.name(x)) + '</b><div>' + esc(x.section) + ' · ' + esc(x.level) + '</div><div>LRN: <b>' + esc(x.lrn) + '</b></div><div>PIN: last 4 digits of your LRN (<b>' + esc(String(x.lrn).slice(-4)) + '</b>) unless your teacher changed it</div><div style="font-size:9px;color:#555">' + esc(s.appName) + ' App · ' + esc(link) + '</div></div></div>'; }).join('') + '</div>';
  };
  R.testResults = function (o) {
    var A = o.A;
    return letterhead('Assessment Results: ' + A.title, ({ pre: 'Pre-Test', post: 'Post-Test', releveling: 'Releveling Exam', monthly: 'Monthly Long Quiz', exam: 'Term Exam' }[A.type] || '') + ' · Passing ' + (A.passPct || 75) + '%') +
      '<table><tr><th>#</th><th>Learner</th><th>Section</th><th>Sex</th><th>Score</th><th>Percentage Score</th><th>Comprehension Level</th><th>Remarks</th></tr>' + o.data.map(function (x, i) { return '<tr><td>' + (i + 1) + '</td><td class="l">' + esc(P.name(x.s)) + '</td><td>' + esc(x.s.section) + '</td><td>' + esc(x.s.sex) + '</td><td>' + x.rp.score + '/' + x.rp.total + '</td><td>' + x.rp.pct + '%</td><td>' + esc((x.ip || P.interp(x.rp.pct)).name) + '</td><td>' + (x.rp.pendingManual ? 'To check' : x.passed ? 'Passed' : 'Below') + '</td></tr>'; }).join('') + '</table>' +
      bandSummary(o.data.map(function (x) { return x.rp.pct; })) + '<div class="note2"><b>Percentage Score</b> = Total No. of Correct Responses ÷ ' + P.sum(P.scoreItems(A).map(function (i) { return Number(i.pts) || 1; })) + ' items × 100. Interpretation: ' + interpText() + '</div>' + signatures();
  };

  /* ---------------- v1.6: analysis reports ---------------- */
  function interpText() { var b = P.interpCfg().bands.slice().sort(function (x, y) { return x.min - y.min; }); return b.map(function (x, i) { return esc(x.name) + ' ' + x.min + '–' + (b[i + 1] ? b[i + 1].min - 1 : 100) + '%'; }).join(' · '); }
  function bandSummary(pcts) {
    var b = P.interpCfg().bands.slice().sort(function (x, y) { return x.min - y.min; }), n = pcts.length, cnt = b.map(function () { return 0; });
    pcts.forEach(function (p) { cnt[P.interp(p).idx]++; });
    return '<h4>Scoring and interpretation</h4><table><tr><th>Percentage Score</th><th>Comprehension Level</th><th>Description</th><th>No. of learners</th><th>%</th></tr>' + b.map(function (x, i) { return '<tr><td>' + x.min + '% to ' + (b[i + 1] ? b[i + 1].min - 1 : 100) + '%</td><td><b>' + esc(x.name) + '</b></td><td class="l">' + esc(x.desc || '') + '</td><td>' + cnt[i] + '</td><td>' + P.pct(cnt[i], n) + '%</td></tr>'; }).join('') + '<tr style="font-weight:700"><td colspan="3" class="l">TOTAL</td><td>' + n + '</td><td>100%</td></tr></table>';
  }
  function bar(p, c) { return '<div class="bar"><i style="width:' + Math.max(0, Math.min(100, p)) + '%;background:' + (c || '#8E1A58') + '"></i></div>'; }
  function inScope(rows, o) { var sm = {}; P.tFiltered().forEach(function (s) { sm[s.lrn] = s; }); return (rows || []).filter(function (r) { var s = sm[r.lrn]; return s && (!o.section || s.section === o.section); }); }
  function stu(lrn) { return P.studs().find(function (s) { return s.lrn === lrn; }) || { last: lrn, first: '', section: '' }; }
  function stats(A, rows) {
    var L = rows.map(function (r) { return P.Analysis.learner(r, A); }), p = L.map(function (x) { return x.pct; }), sc = L.map(function (x) { return x.score; });
    var mean = p.length ? P.avg(p) : 0, sd = p.length > 1 ? Math.sqrt(P.avg(p.map(function (x) { return (x - mean) * (x - mean); }))) : 0;
    return { n: rows.length, L: L, mps: Math.round(mean * 10) / 10, sd: Math.round(sd * 10) / 10, hi: p.length ? Math.max.apply(null, p) : 0, lo: p.length ? Math.min.apply(null, p) : 0, meanScore: sc.length ? Math.round(P.avg(sc) * 10) / 10 : 0, total: L[0] ? L[0].total : 0 };
  }
  R.itemAnalysis = function (o) {
    var A = o.A, rows = inScope(o.rows, o), st = stats(A, rows), items = P.Analysis.items(A, rows), mp = Number(S().masteryPct) || 75;
    var nSo = rows.filter(function (r) { return r.scoreOnly; }).length, nIt = rows.length - nSo, g = Math.max(1, Math.round(nIt * 0.27));
    var h = letterhead('Item Analysis: ' + A.title, subFor(o) + ' · ' + rows.length + ' examinee(s)' + (nSo ? ' · ' + nIt + ' with item answers' : ''));
    h += '<div class="kpis"><div><b>' + st.n + '</b>Examinees</div><div><b>' + st.meanScore + ' / ' + st.total + '</b>Mean score</div><div><b>' + st.mps + '%</b>MPS</div><div><b>' + st.sd + '</b>SD (%)</div><div><b>' + st.lo + '–' + st.hi + '%</b>Lowest–highest</div></div>';
    if (nSo) h += '<div class="note2">ℹ ' + nSo + ' paper result(s) were encoded as a <b>score only</b>. They count in the mean score and MPS above, but not in the item statistics below (no item answers). To include them, encode their answers per item.</div>';
    if (nIt < 20) h += '<div class="note2">⚠ Only ' + nIt + ' examinee(s) with item answers. Item statistics are more reliable with 20 or more. Upper/lower groups = top and bottom 27% (' + g + ' learner' + (g > 1 ? 's' : '') + ' each).</div>';
    h += '<table><tr><th>Item</th><th>Skill</th><th>Key</th><th>A</th><th>B</th><th>C</th><th>D</th><th>Blank</th><th>Difficulty index (p)</th><th>Interpretation</th><th>Discrimination (D)</th><th>Interpretation</th><th>Decision</th><th>Remarks</th></tr>' +
      items.map(function (x) {
        var it = x.it, opt = function (L) { if (!x.opts) return '—'; var c = x.opts[L]; if (!c || !(it.opts || [])[L.charCodeAt(0) - 65]) return '—'; return L === it.ans ? '<b>' + c.all + '*</b>' : c.all; };
        var rem = []; if (x.badDistractors && x.badDistractors.length) rem.push('Check distractor ' + x.badDistractors.join(', ')); if (x.p != null && x.mastery < mp) rem.push('Least mastered');
        return '<tr><td><b>' + x.no + '</b></td><td>' + esc(x.skill ? P.skillName(x.skill).replace(' Comprehension', '').replace('Reading Comprehension (general)', 'Comprehension') : '—') + '</td><td>' + esc(it.type === 'mcq' ? it.ans : it.type) + '</td>' + ['A', 'B', 'C', 'D'].map(function (L) { return '<td>' + opt(L) + '</td>'; }).join('') + '<td>' + (x.opts ? x.blank : '—') + '</td>' +
          '<td>' + (x.p != null ? x.p.toFixed(2) : '—') + '</td><td>' + esc(x.diff) + '</td><td>' + (x.D != null ? x.D.toFixed(2) : '—') + '</td><td>' + esc(x.disc || '—') + '</td><td class="' + (x.verdict === 'Retain' ? 'good' : x.verdict === 'Reject' ? 'bad' : '') + '">' + esc(x.verdict) + '</td><td class="l">' + esc(rem.join('; ')) + '</td></tr>';
      }).join('') + '</table>';
    var cnt = { Retain: 0, Revise: 0, Reject: 0 }; items.forEach(function (x) { if (cnt[x.verdict] != null) cnt[x.verdict]++; });
    h += '<p class="small"><b>Summary:</b> Retain ' + cnt.Retain + ' · Revise ' + cnt.Revise + ' · Reject ' + cnt.Reject + ' · * = correct answer.</p>';
    var least = items.filter(function (x) { return x.p != null && x.mastery < mp; }).sort(function (a, b) { return a.mastery - b.mastery; });
    h += '<h4>Least mastered items (mastery below ' + mp + '%)</h4>' + (least.length ? '<table><tr><th>Rank</th><th>Item</th><th class="l">Question</th><th>Skill</th><th>Mastery</th><th>Descriptive level</th></tr>' + least.map(function (x, i) { return '<tr><td>' + (i + 1) + '</td><td>' + x.no + '</td><td class="l">' + esc(String(x.it.q || '').slice(0, 120)) + '</td><td>' + esc(x.skill ? P.skillName(x.skill) : '—') + '</td><td>' + x.mastery + '%</td><td>' + esc(P.masteryLevel(x.mastery)) + '</td></tr>'; }).join('') + '</table>' : '<p class="small">None — every item reached ' + mp + '% mastery.</p>');
    h += '<div class="note2"><b>How to read this.</b> <b>Difficulty index p</b> = proportion of learners who got the item right (0.81–1.00 very easy · 0.61–0.80 easy · 0.41–0.60 average · 0.21–0.40 difficult · 0–0.20 very difficult). <b>Discrimination index D</b> = p of the upper 27% − p of the lower 27% (≥0.40 very good · 0.30–0.39 good · 0.20–0.29 fair · 0–0.19 poor · negative = the item misleads the better readers). ' +
      '<b>Decision:</b> Retain = average difficulty (0.21–0.80) and D ≥ 0.20; Revise = one of the two is not met; Reject = both not met, or D is negative. A distractor needs checking if nobody chose it or if more upper-group than lower-group learners chose it. MPS = mean percentage score.</div>';
    return h + signatures();
  };
  function skillRows(A, rows) { return P.Analysis.skills(A, rows); }
  R.skills = function (o) {
    var pre = o.pre, post = o.post, sup = Number(S().supportPct) || 50;
    pre.rows = inScope(pre.rows, o); if (post) post.rows = inScope(post.rows, o);
    var a = skillRows(pre.A, pre.rows), b = post ? skillRows(post.A, post.rows) : null;
    var keys = P.SKILLS.map(function (k) { return k[0]; }).concat(['comp']).filter(function (k) { return a.skills[k] || (b && b.skills[k]); });
    var title = post ? 'Reading Skills Profile: Pre-Test vs Post-Test' : 'Reading Skills Profile';
    var h = letterhead(title, subFor(o) + ' · ' + esc(pre.A.title) + (post ? ' → ' + esc(post.A.title) : ''));
    if (!keys.length) return h + '<p>No items of these tests are tagged with a reading skill. In Tests → Edit, set the <b>Skill area</b> of each part (Vocabulary, Literal, Inferential, Knowledge Construction, Reading Comprehension).</p>' + signatures();
    h += '<h4>A. Literacy domain results (whole group)</h4><table><tr><th class="l">Domain</th><th>' + (post ? 'Pre-test mean' : 'Mean') + '</th><th style="width:110px"></th><th>Learners above ' + sup + '%</th>' + (post ? '<th>Post-test mean</th><th style="width:110px"></th><th>Learners above ' + sup + '%</th><th>Gain</th>' : '') + '<th>Descriptive level</th></tr>' +
      keys.map(function (k) {
        var x = a.skills[k], y = b && b.skills[k], col = k === 'comp' ? '#8E1A58' : P.skillColor(k), last = y || x;
        return '<tr' + (k === 'comp' ? ' style="font-weight:700"' : '') + '><td class="l">' + esc(k === 'comp' ? 'Reading Comprehension (overall)' : P.skillName(k)) + '</td><td>' + (x ? x.mean + '%' : '—') + '</td><td>' + (x ? bar(x.mean, col) : '') + '</td><td>' + (x ? x.above + ' of ' + x.n : '—') + '</td>' +
          (post ? '<td>' + (y ? y.mean + '%' : '—') + '</td><td>' + (y ? bar(y.mean, col) : '') + '</td><td>' + (y ? y.above + ' of ' + y.n : '—') + '</td><td class="' + (x && y ? (y.mean - x.mean >= 0 ? 'good' : 'bad') : '') + '">' + (x && y ? (y.mean - x.mean >= 0 ? '+' : '') + (y.mean - x.mean) + ' pts' : '—') + '</td>' : '') +
          '<td>' + (last ? esc(P.masteryLevel(last.mean)) : '') + '</td></tr>';
      }).join('') + '</table>';
    var basis = b || a, pri = keys.filter(function (k) { return basis.skills[k]; }).sort(function (p, q) { return basis.skills[p].above / basis.skills[p].n - basis.skills[q].above / basis.skills[q].n; });
    var lbl = ['highest priority', 'intensive intervention', 'guided practice', 'reinforcement', 'continued support', 'continued support'];
    h += '<h4>B. Priority areas for intervention (' + (b ? 'post-test' : 'this test') + ')</h4><ol class="small">' + pri.map(function (k, i) { var x = basis.skills[k]; return '<li><b>' + esc(k === 'comp' ? 'Reading Comprehension (overall)' : P.skillName(k)) + '</b> — ' + lbl[Math.min(i, lbl.length - 1)] + ' (' + x.above + ' of ' + x.n + ' learners above ' + sup + '%)</li>'; }).join('') + '</ol>';
    // per section
    var secOf = function (lrn) { return stu(lrn).section || '—'; }, secs = {};
    [a, b].forEach(function (z, zi) { if (!z) return; z.per.forEach(function (o2) { var sc = secOf(o2.r.lrn); secs[sc] = secs[sc] || [{}, {}]; keys.forEach(function (k) { var v = o2.L.skills[k]; if (v && v.t) { secs[sc][zi][k] = secs[sc][zi][k] || []; secs[sc][zi][k].push(v.e / v.t * 100); } }); }); });
    h += '<h4>C. Mean % per section' + (post ? ' (pre → post)' : '') + '</h4><table><tr><th class="l">Section</th>' + keys.map(function (k) { return '<th>' + esc(k === 'comp' ? 'Reading Comp. (overall)' : P.skillName(k).replace(' Comprehension', '')) + '</th>'; }).join('') + '</tr>' +
      Object.keys(secs).sort().map(function (sc) { return '<tr><td class="l">' + esc(sc) + '</td>' + keys.map(function (k) { var x = secs[sc][0][k], y = secs[sc][1][k], f = function (v) { return v ? Math.round(P.avg(v)) + '%' : '—'; }; return '<td>' + f(x) + (post ? ' → <b>' + f(y) + '</b>' : '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
    // interpretation distribution
    h += '<h4>D. Comprehension level (' + (P.interpCfg().mode === 'custom' ? 'customized' : 'PEARL standard') + ')</h4>';
    var bands = P.interpCfg().bands.slice().sort(function (x, y) { return x.min - y.min; });
    var dist = function (z) { var c = bands.map(function () { return 0; }); z.per.forEach(function (o2) { c[P.interp(o2.L.pct).idx]++; }); return c; }, da = dist(a), db = b ? dist(b) : null;
    h += '<table><tr><th>Percentage Score</th><th>Level</th><th>' + (post ? 'Pre-test' : 'Learners') + '</th>' + (post ? '<th>Post-test</th>' : '') + '</tr>' + bands.map(function (x, i) { return '<tr><td>' + x.min + '–' + (bands[i + 1] ? bands[i + 1].min - 1 : 100) + '%</td><td><b>' + esc(x.name) + '</b></td><td>' + da[i] + ' (' + P.pct(da[i], a.per.length) + '%)</td>' + (db ? '<td>' + db[i] + ' (' + P.pct(db[i], b.per.length) + '%)</td>' : '') + '</tr>'; }).join('') + '</table>';
    // per learner
    var lrns = {}; a.per.forEach(function (x) { lrns[x.r.lrn] = { a: x.L }; }); if (b) b.per.forEach(function (x) { lrns[x.r.lrn] = Object.assign(lrns[x.r.lrn] || {}, { b: x.L }); });
    var list = P.sortBy(Object.keys(lrns), function (l) { var s2 = stu(l); return (s2.section || '') + P.name(s2); });
    h += '<h4>E. Learners (skill %' + (post ? ', post-test' : '') + '; red = at or below ' + sup + '%)</h4><table><tr><th>#</th><th class="l">Learner</th><th>Section</th>' + keys.map(function (k) { return '<th>' + esc(k === 'comp' ? 'Comp.' : P.skillName(k).split(' ')[0]) + '</th>'; }).join('') + '<th>Percentage Score</th><th>Level</th></tr>' +
      list.map(function (l, i) { var z = lrns[l].b || lrns[l].a, s2 = stu(l); return '<tr><td>' + (i + 1) + '</td><td class="l">' + esc(P.name(s2)) + '</td><td>' + esc(s2.section) + '</td>' + keys.map(function (k) { var v = z.skills[k]; if (!v || !v.t) return '<td>—</td>'; var p = Math.round(v.e / v.t * 100); return '<td class="' + (p <= sup ? 'bad' : '') + '">' + p + '%</td>'; }).join('') + '<td>' + z.pct + '%</td><td>' + esc(z.interp.name) + '</td></tr>'; }).join('') + '</table>';
    return h + signatures();
  };
  R.intervention = function (o) {
    var A = o.A, rows = inScope(o.rows, o), sk = P.Analysis.skills(A, rows), items = P.Analysis.items(A, rows), mp = Number(S().masteryPct) || 75, sup = Number(S().supportPct) || 50;
    var h = letterhead('Intervention Plan', subFor(o) + ' · Based on: ' + esc(A.title) + ' (' + rows.length + ' learners)');
    var keys = Object.keys(sk.skills).sort(function (p, q) { return sk.skills[p].mean - sk.skills[q].mean; });
    var least = keys.filter(function (k) { return sk.skills[k].mean < mp; });
    h += '<p class="small">Least-mastered skills = mean below <b>' + mp + '%</b>. Learners needing intervention = <b>' + sup + '%</b> or below in that skill. Cells with a dashed outline can be typed in before printing.</p>';
    if (!keys.length) h += '<div class="note2">No items are tagged with a reading skill. In Tests → Edit, set the <b>Skill area</b> of each part. The plan below uses the least-mastered items only.</div>';
    h += '<table><tr><th class="l">Least learned skill</th><th>Mean / mastery</th><th>Learners needing intervention</th><th class="l">Least mastered items</th><th class="l" style="width:28%">Intervention activities</th><th>Time frame</th><th>Person responsible</th><th class="l">Expected outcome</th></tr>' +
      (least.length ? least : keys.slice(0, 2)).map(function (k) {
        var x = sk.skills[k], its = items.filter(function (it) { return (k === 'comp' ? P.isCompSkill(it.skill) : it.skill === k) && it.p != null && it.mastery < mp; }).map(function (it) { return it.no; });
        return '<tr><td class="l"><b>' + esc(x.name) + '</b></td><td>' + x.mean + '%<br><span class="small">' + esc(P.masteryLevel(x.mean)) + '</span></td><td>' + x.need.length + ' of ' + x.n + '</td><td class="l">' + (its.length ? 'Items ' + its.join(', ') : '—') + '</td>' +
          '<td class="l"><div class="ed" contenteditable="true"><ul style="margin:0;padding-left:14px">' + (P.INTERVENTIONS[k] || P.INTERVENTIONS.rc).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div></td>' +
          '<td><div class="ed" contenteditable="true">' + esc('2–4 weeks') + '</div></td><td><div class="ed" contenteditable="true">' + esc('Reading teacher / ARAL facilitator') + '</div></td><td class="l"><div class="ed" contenteditable="true">' + esc('At least ' + (sup + 25) + '% mastery in ' + x.name + ' on the post-test') + '</div></td></tr>';
      }).join('') + '</table>';
    if (!least.length && keys.length) h += '<p class="small good">Every tagged skill reached ' + mp + '% mastery. The two lowest skills are shown for enrichment.</p>';
    // learners grouped by skill
    h += '<h4>Learners who need intervention, by skill</h4>';
    (least.length ? least : keys.slice(0, 2)).forEach(function (k) {
      var x = sk.skills[k], need = P.sortBy(x.list.filter(function (v) { return v.pct <= sup; }), function (v) { return v.pct; });
      h += '<p class="small"><b>' + esc(x.name) + '</b> (' + need.length + '): ' + (need.length ? need.map(function (v) { var s2 = stu(v.lrn); return esc(P.name(s2)) + ' <span class="bad">' + v.pct + '%</span> (' + esc(s2.section) + ')'; }).join('; ') : 'none') + '</p>';
    });
    var low = P.interpCfg().bands.slice().sort(function (x, y) { return x.min - y.min; })[0];
    var lowL = sk.per.filter(function (o2) { return P.interp(o2.L.pct).idx === 0; });
    h += '<h4>Learners in the ' + esc(low.name) + ' level (' + lowL.length + ') — targeted support</h4><p class="small">' + (lowL.length ? P.sortBy(lowL, function (o2) { return o2.L.pct; }).map(function (o2) { var s2 = stu(o2.r.lrn); return esc(P.name(s2)) + ' (' + o2.L.pct + '%, ' + esc(s2.section) + ')'; }).join('; ') : 'None.') + '</p>';
    return h + signatures();
  };
  R.phones = function (o) {
    var st = students(o), withP = st.filter(function (s) { return s.device; }), noP = st.filter(function (s) { return !s.device; });
    var bySec = P.groupBy(st, function (s) { return s.section || '—'; }), secs = Object.keys(bySec).sort();
    var h = letterhead('Phone Registration Report', subFor(o) + ' · ' + withP.length + ' of ' + st.length + ' learners (' + P.pct(withP.length, st.length) + '%) have a registered phone');
    h += '<h4>A. Summary per section</h4><table><tr><th class="l">Section</th><th>Learners</th><th>With registered phone</th><th>Without</th><th>% registered</th></tr>' +
      secs.map(function (sec) { var a = bySec[sec], w = a.filter(function (s) { return s.device; }).length; return '<tr><td class="l">' + esc(sec) + '</td><td>' + a.length + '</td><td>' + w + '</td><td>' + (a.length - w) + '</td><td>' + P.pct(w, a.length) + '%</td></tr>'; }).join('') +
      '<tr style="font-weight:700"><td class="l">TOTAL</td><td>' + st.length + '</td><td>' + withP.length + '</td><td>' + noP.length + '</td><td>' + P.pct(withP.length, st.length) + '%</td></tr></table>';
    var list = function (title, arr, withPhone) {
      if (!arr.length) return '<h4>' + title + '</h4><p class="small">None.</p>';
      var g = P.groupBy(arr, function (s) { return s.section || '—'; });
      return '<h4>' + title + ' (' + arr.length + ')</h4>' + Object.keys(g).sort().map(function (sec) {
        return '<p class="small" style="margin:8px 0 4px"><b>' + esc(sec) + '</b> — ' + g[sec].length + '</p><table><tr><th>#</th><th class="l">Learner</th><th>LRN</th><th>Sex</th><th>Level</th>' + (withPhone ? '<th class="l">Phone</th>' : '<th class="l">Remarks</th>') + '</tr>' +
          P.sortBy(g[sec], function (s) { return P.name(s); }).map(function (s, i) { return '<tr><td>' + (i + 1) + '</td><td class="l">' + esc(P.name(s)) + '</td><td>' + esc(s.lrn) + '</td><td>' + esc(s.sex || '') + '</td><td>' + esc(s.level) + '</td><td class="l">' + (withPhone ? esc(s.deviceInfo || 'Registered') : '') + '</td></tr>'; }).join('') + '</table>';
      }).join('');
    };
    h += list('B. Learners WITHOUT a registered phone', noP, false);
    h += list('C. Learners WITH a registered phone', withP, true);
    h += '<div class="note2">A phone is registered the first time a learner logs in on it. Learners who use a shared classroom phone or read aloud to the teacher stay in list B. Use the Remarks column to note the follow-up (e.g. no phone, borrowed phone, will log in on Monday).</div>';
    return h + signatures();
  };
  R.dailySkills = function (o) {
    var st = students(o), ok = {}; st.forEach(function (s) { ok[s.lrn] = s; });
    var daily = (o.daily || []).filter(function (d) { return ok[d.lrn]; }), sup = Number(S().supportPct) || 50;
    var keys = P.SKILLS.map(function (k) { return k[0]; });
    var h = letterhead('Reading Skills from the Daily PEARL Quizzes', subFor(o) + ' · ' + daily.length + ' quiz submissions');
    var all = P.Analysis.daily(daily); keys = keys.filter(function (k) { return all[k]; });
    if (!keys.length) return h + '<p>No quiz answers yet.</p>' + signatures();
    var map = S().skillMap || P.DEFAULT_SETTINGS.skillMap;
    h += '<p class="small">Question → skill: ' + map.map(function (k, i) { return 'Q' + (i + 1) + ' ' + esc(P.skillName(k)); }).join(' · ') + ' (change in Settings; a lesson question can also have its own skill).</p>';
    h += '<table><tr><th class="l">Skill</th><th>Correct</th><th style="width:160px"></th><th>Answers</th><th>Descriptive level</th></tr>' + P.sortBy(keys, function (k) { return all[k].ok / all[k].n; }).map(function (k) { var p = Math.round(all[k].ok / all[k].n * 100); return '<tr><td class="l">' + esc(P.skillName(k)) + '</td><td><b>' + p + '%</b></td><td>' + bar(p, P.skillColor(k)) + '</td><td>' + all[k].n + '</td><td>' + esc(P.masteryLevel(p)) + '</td></tr>'; }).join('') + '</table>';
    var secs = P.groupBy(daily, function (d) { return ok[d.lrn].section || '—'; });
    h += '<h4>Per section</h4><table><tr><th class="l">Section</th>' + keys.map(function (k) { return '<th>' + esc(P.skillName(k).replace(' Comprehension', '')) + '</th>'; }).join('') + '</tr>' + Object.keys(secs).sort().map(function (sc) { var x = P.Analysis.daily(secs[sc]); return '<tr><td class="l">' + esc(sc) + '</td>' + keys.map(function (k) { return '<td>' + (x[k] ? Math.round(x[k].ok / x[k].n * 100) + '%' : '—') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
    var byL = P.groupBy(daily, function (d) { return d.lrn; });
    h += '<h4>Learners (red = at or below ' + sup + '%)</h4><table><tr><th>#</th><th class="l">Learner</th><th>Section</th><th>Quizzes</th>' + keys.map(function (k) { return '<th>' + esc(P.skillName(k).split(' ')[0]) + '</th>'; }).join('') + '</tr>' +
      P.sortBy(Object.keys(byL), function (l) { return (ok[l].section || '') + P.name(ok[l]); }).map(function (l, i) { var x = P.Analysis.daily(byL[l]); return '<tr><td>' + (i + 1) + '</td><td class="l">' + esc(P.name(ok[l])) + '</td><td>' + esc(ok[l].section) + '</td><td>' + byL[l].length + '</td>' + keys.map(function (k) { if (!x[k]) return '<td>—</td>'; var p = Math.round(x[k].ok / x[k].n * 100); return '<td class="' + (p <= sup ? 'bad' : '') + '">' + p + '%</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
    return h + signatures();
  };

  R.teachers = function (o) {
    var r = o.stats, ts = P.sortBy(r.teachers.filter(function (t) { return t.role; }), function (t) { return -(t.checks * 1000 + (t.pct || 0)); });
    var h = letterhead('Teachers\' Checking Progress Report', 'Period: ' + esc(o.period));
    h += '<h4>A. Checking progress per teacher</h4><table><tr><th>Rank</th><th>Teacher</th><th>Assigned sections</th><th>Assigned work</th><th>Checked</th><th>%</th><th>Checked by the teacher</th><th>Personal comments</th><th>Median time to check</th><th>Learner completion</th></tr>' +
      ts.map(function (t, i) { return '<tr><td>' + (i + 1) + '</td><td class="l">' + esc(t.name) + '</td><td class="l">' + esc(t.sections.join(', ')) + '</td><td>' + t.assigned + '</td><td>' + t.assignedChecked + '</td><td>' + (t.pct != null ? t.pct + '%' : '—') + '</td><td>' + t.checks + '</td><td>' + t.comments + '</td><td>' + P.fmtHrs(t.median) + '</td><td>' + (t.engagement != null ? t.engagement + '%' : '—') + '</td></tr>'; }).join('') + '</table>';
    h += '<h4>B. Checking per section</h4><table><tr><th>Section</th><th>Learners</th><th>Assigned teacher(s)</th><th>Submitted</th><th>Checked</th><th>%</th><th>Waiting</th></tr>' +
      P.sortBy(r.sections, function (s) { return s.section; }).map(function (s) { return '<tr><td class="l">' + esc(s.section) + '</td><td>' + s.learners + '</td><td class="l">' + esc(s.teachers.join(', ') || 'Unassigned') + '</td><td>' + s.total + '</td><td>' + s.checked + '</td><td>' + (s.pct != null ? s.pct + '%' : '—') + '</td><td>' + s.pending + '</td></tr>'; }).join('') + '</table>';
    h += '<h4>C. Recognition</h4><table><tr><th>Award</th><th>Awardee(s)</th><th>Basis</th></tr>' + P.AWARDS.map(function (a) { var w = a.pick(ts.filter(function (t) { return t.role; })); return '<tr><td class="l"><b>' + esc(a.title) + '</b></td><td class="l">' + (w.length ? w.map(function (t) { return esc(t.name) + ' (' + esc(a.val(t)) + ')'; }).join('<br>') : '—') + '</td><td class="l">' + esc(a.desc) + '</td></tr>'; }).join('') + '</table>';
    return h + signatures();
  };
  R.certificate = function (o) {
    var s = S(), t = o.teacher, a = o.award;
    return '<div class="cert">' + letterhead('', '').replace(/<div class="rt">.*$/s, '') +
      '<h1>CERTIFICATE OF RECOGNITION</h1><div class="sub">is proudly given to</div><div class="nm">' + esc(String(t.name).replace(/\.(?=[A-Za-zÑñ])/g, '. ').replace(/\s+/g, ' ').trim().toUpperCase()) + '</div>' +
      '<div class="aw">' + esc(a.title) + '</div><div class="seal"></div><div class="cbody">' +
      '<p>for outstanding dedication in checking and giving feedback on learners\' work (' + esc(o.value) + ') in the <b>' + esc(s.programFull) + ' (' + esc(s.appName) + ')</b> during ' + esc(o.period) + ', helping our learners read with purpose and speak with confidence.</p>' +
      '<p>Given this ' + esc(new Date().toLocaleDateString('en-PH', { day: 'numeric', month: 'long', year: 'numeric' })) + ' at ' + esc(s.schoolName) + ', ' + esc(s.schoolAddress) + '.</p></div>' +
      '<div class="sig"><div><div class="n">' + esc(s.coordinator || '') + '</div><div class="t">' + esc(s.coordinatorTitle) + '</div></div><div><div class="n">' + esc(s.principal || '') + '</div><div class="t">' + esc(s.principalTitle) + '</div></div></div></div>';
  };

  var TITLES = { survey: 'Survey Results', relevelResults: 'Releveling Exam Results', phones: 'Phone Registration Report', itemAnalysis: 'Item Analysis', skills: 'Reading Skills Profile', intervention: 'Intervention Plan', dailySkills: 'Daily Quiz Skills', progress: 'Progress Chart', audio: 'Audio Recording Tracker', sections: 'Completion Summary', watch: 'WATCH Report', improved: 'Most Improved', points: 'Points Summary', literacy: 'Literacy Assessment Summary', releveling: 'Releveling Report', teachers: 'Teachers\' Checking Progress', certificate: 'Certificate of Recognition', cards: 'Learner Login Cards', testResults: 'Test Results' };
  P.Reports = {
    open: function (type, o) {
      o = o || {};
      if (!P.T.dash) return P.toast('Data is still loading.');
      var html = R[type](o);
      var tools = (o.csv ? '<button class="btn sm soft" data-csv>⬇ CSV</button>' : '') + (type === 'literacy' ? '<select class="in" style="max-width:220px;min-height:34px;padding:4px 8px" data-mode><option value="current">Current levels</option><option value="pre">Pre-test (BoSY)</option><option value="post">Post-test</option></select>' : '');
      var ov = show(TITLES[type] || 'Report', html, tools);
      var cb = ov.querySelector('[data-csv]'); if (cb) cb.onclick = function () { P.download(o.csvName || 'report.csv', o.csv(), 'text/csv'); };
      var md = ov.querySelector('[data-mode]');
      if (md) { md.value = o.mode || 'current'; md.onchange = function () { o.mode = md.value; ov.querySelector('.sheet').innerHTML = R[type](o); }; }
    }
  };
})();
