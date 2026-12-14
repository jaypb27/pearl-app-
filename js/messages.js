/* PEARL App v1.7 — Messages: teachers notify learners (one, several, a section, a level, everyone);
   learners read them in the app (also offline, once downloaded) and can reply. */
(function () {
  'use strict';
  var P = window.P, esc = P.esc;
  var M = P.Msg = { list: [], stamp: '', fetchedAt: 0, busy: null, lrn: '' };

  function sess() { return P.state.session || {}; }
  function isLearner() { return sess().role === 'student'; }
  function key(k) { return k + ':' + sess().lrn; }
  function when(iso) { return P.fmtWhen ? P.fmtWhen(new Date(iso)) : new Date(iso).toLocaleString(); }

  /* ---------- learner: cache, fetch, unread ---------- */
  M.load = function () {
    if (!isLearner()) return Promise.resolve([]);
    if (M.lrn === sess().lrn) return Promise.resolve(M.list);
    return Promise.all([P.kvGet(key('msgs')), P.kvGet(key('msgread')), P.kvGet(key('msgout'))]).then(function (a) {
      var c = a[0] || {}; M.lrn = sess().lrn; M.readLocal = a[1] || {}; M._pend = a[2] || [];
      M.list = (c.list || []).filter(function (x) { return !x.pending && x.kind !== 'auto'; }).concat(M.pendingAsMsgs()); M.stamp = c.stamp || '';
      return P.kvGet(key('autonotes')).then(function (an) { M.auto = an || []; M.list = M.list.concat(M.auto); M.badge(); return M.list; });
    });
  };
  M.readLocal = {};
  M.isRead = function (m) { return m.seen || M.readLocal[m.id] || String(m.from).indexOf('lrn:') === 0; };
  M.unread = function () { return M.list.filter(function (m) { return !M.isRead(m); }).length; };
  M.badge = function () {
    var n = M.unread();
    P.$$('[data-msgs] .bdg').forEach(function (b) { b.textContent = n > 9 ? '9+' : n; b.classList.toggle('hide', !n); });
  };
  /* replies typed while offline wait here and are sent at the next fetch */
  function flushReplies() {
    return P.kvGet(key('msgout')).then(function (q) {
      q = q || []; if (!q.length) return;
      var s = sess(), left = [];
      return q.reduce(function (pr, r) {
        return pr.then(function () { return P.api('replyMessage', { lrn: s.lrn, pinHash: s.pinHash, replyTo: r.replyTo, text: r.text, id: r.id }); })
          .catch(function (e) { if (e.network) left.push(r); else P.toast('A reply could not be sent: ' + e.message, 'bad'); });
      }, Promise.resolve()).then(function () { M._pend = left; return P.kvSet(key('msgout'), left); });
    });
  }
  M.fetch = function (opt) {
    opt = opt || {};
    if (!isLearner() || !P.apiUrl()) return Promise.resolve(M.list);
    if (M.busy) return M.busy;
    if (!opt.force && Date.now() - M.fetchedAt < 45000) return Promise.resolve(M.list);
    var s = sess(), before = {};
    M.list.forEach(function (m) { before[m.id] = 1; });
    var read = Object.keys(M.readLocal).filter(function (id) { return M.readLocal[id] === 1 && id.indexOf('auto-') !== 0; });
    M.busy = M.load().then(flushReplies).then(function () {
      return P.api('myMessages', { lrn: s.lrn, pinHash: s.pinHash, read: read });
    }).then(function (res) {
      M.fetchedAt = Date.now();
      read.forEach(function (id) { M.readLocal[id] = 2; }); // 2 = the server knows
      M.list = (res.messages || []).concat(M.pendingAsMsgs()).concat(M.auto || []);
      M.stamp = (P.state.stamps && P.state.stamps.messages) || M.stamp;
      if (res.retest) applyRetest(res.retest);
      var fresh = M.list.filter(function (m) { return !before[m.id] && !M.isRead(m); });
      return Promise.all([P.kvSet(key('msgs'), { list: M.list.filter(function (m) { return m.kind !== 'auto'; }), stamp: M.stamp }), P.kvSet(key('msgread'), M.readLocal)]).then(function () {
        M.badge();
        if (fresh.length) notify(fresh);
        P.emit('messages');
        return M.list;
      });
    }).catch(function () { return M.list; }).then(function (l) { M.busy = null; return l; });
    return M.busy;
  };
  M.pendingAsMsgs = function () { return (M._pend || []).map(function (r) { return { id: r.id, at: r.at, from: 'lrn:' + sess().lrn, fromName: 'Me', text: r.text, replyTo: r.replyTo, kind: 'reply', pending: true }; }); };
  /* a new retest grant arrives with the messages (faster than waiting for the learner list) */
  function applyRetest(rt) {
    var st = P.state.students.find(function (x) { return x.lrn === sess().lrn; });
    if (st && JSON.stringify(st.retest || {}) !== JSON.stringify(rt)) { st.retest = rt; P.kvSet('students', P.state.students); P.emit('retest'); }
  }
  M.onStamp = function (stamp) {
    if (!stamp || stamp === M.stamp) return;
    if (isLearner()) M.fetch({ force: true }); else if (sess().role) { M.stamp = stamp; P.emit('msgstamp'); }
  };

  /* ---------- notifications ---------- */
  M.notify = notify;
  function notify(fresh) {
    var m = fresh[fresh.length - 1];
    var bar = document.createElement('button'); bar.className = 'msg-pop';
    bar.innerHTML = '<span class="mp-ic">' + P.icon('bell', 20) + '</span><span class="mp-t"><b>' + esc(fresh.length > 1 ? fresh.length + ' new notices' : m.kind === 'auto' ? (m.title || 'Reminder') : 'New message from ' + (m.fromName || 'your teacher')) + '</b><span>' + esc(String(m.text).slice(0, 90)) + '</span></span>';
    bar.onclick = function () { bar.remove(); M.open(); };
    document.body.appendChild(bar); requestAnimationFrame(function () { bar.classList.add('in'); });
    setTimeout(function () { bar.classList.remove('in'); setTimeout(function () { bar.remove(); }, 300); }, 9000);
    try { if (navigator.vibrate) navigator.vibrate([80, 60, 80]); } catch (e) { }
    // a phone notification too, when the learner allowed it (shows while the app is open or in the background)
    try {
      if (window.Notification && Notification.permission === 'granted' && navigator.serviceWorker && document.visibilityState !== 'visible')
        navigator.serviceWorker.ready.then(function (reg) { reg.showNotification((P.state.settings.appName || 'PEARL') + ': ' + (m.kind === 'auto' ? (m.title || 'Reminder') : (m.fromName || 'Teacher')), { body: String(m.text).slice(0, 140), icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: m.kind === 'auto' ? 'pearl-' + m.id : 'pearl-msg' }); });
    } catch (e) { }
  }

  /* ---------- learner inbox ---------- */
  M.open = function () {
    M.load().then(function () {
      var m = P.modal(P.icon('bell', 20) + ' Messages', '<div id="inbox"></div>', { wide: true });
      var box = P.$('#inbox', m);
      var paint = function () {
        var ids = {}; M.list.forEach(function (x) { ids[x.id] = 1; });
        var top = M.list.filter(function (x) { return (String(x.from).indexOf('u:') === 0 || x.kind === 'auto') && (!x.replyTo || !ids[x.replyTo]); });
        var replies = P.groupBy(M.list.filter(function (x) { return x.replyTo && ids[x.replyTo]; }), function (x) { return x.replyTo; });
        top.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
        var canAsk = window.Notification && Notification.permission === 'default';
        box.innerHTML = (canAsk ? '<div class="note info small row" style="margin-bottom:10px;flex-wrap:nowrap">' + P.icon('bell', 18) + '<span class="grow">Get a phone notification for messages, tests and surveys.</span><button class="btn xs" data-notif>Turn on</button></div>' : '') +
          (!P.state.online ? '<p class="tiny muted" style="margin-top:0">You are offline. These are the messages saved on this phone.</p>' : '') +
          (top.length ? top.map(function (x) {
            var rs = (replies[x.id] || []).slice().sort(function (a, b) { return a.at < b.at ? -1 : 1; }), unread = !M.isRead(x);
            return '<div class="msg-card' + (unread ? ' unread' : '') + '"><div class="row between" style="flex-wrap:nowrap"><b>' + esc(x.kind === 'auto' ? (x.title || 'Reminder') : (x.fromName || 'Teacher')) + (x.kind === 'retest' ? ' <span class="chip ok">Retest</span>' : '') + (x.kind === 'auto' ? ' <span class="chip gray">automatic</span>' : '') + '</b><span class="tiny muted">' + esc(when(x.at)) + '</span></div>' +
              '<div class="msg-text">' + esc(x.text) + '</div>' +
              rs.map(function (r) { var mine = String(r.from).indexOf('lrn:') === 0; return '<div class="msg-reply ' + (mine ? 'me' : '') + '"><div class="tiny muted">' + (mine ? 'You' : esc(r.fromName)) + ' · ' + esc(when(r.at)) + (r.pending ? ' · waiting for internet' : '') + '</div>' + esc(r.text) + '</div>'; }).join('') +
              (x.kind === 'auto' ? (x.go ? '<div class="row" style="margin-top:8px"><button class="btn sm" data-go="' + esc(x.go) + '">' + esc(x.goLabel || 'Open') + '</button></div>' : '') + '</div>' :
              '<div class="row" style="margin-top:8px;flex-wrap:nowrap"><input class="in grow" maxlength="1000" placeholder="Write a reply…" data-rt="' + esc(x.id) + '"><button class="btn sm" data-send="' + esc(x.id) + '" aria-label="Send reply">' + P.icon('send', 16) + '</button></div></div>');
          }).join('') : '<div class="empty"><div class="e">📭</div>No messages yet. Messages from your teachers will appear here.</div>');
        P.$$('[data-go]', box).forEach(function (b) { b.onclick = function () { m.close(); M.goTo(b.dataset.go); }; });
        var nb = P.$('[data-notif]', box); if (nb) nb.onclick = function () { Notification.requestPermission().then(function () { paint(); }); };
        P.$$('[data-send]', box).forEach(function (b) {
          b.onclick = function () {
            var inp = P.$('[data-rt="' + b.dataset.send + '"]', box), t = inp.value.trim(); if (!t) return;
            M.reply(b.dataset.send, t).then(function () { paint(); });
          };
        });
        // opening the inbox marks the messages as seen (sent to the teacher at the next fetch)
        var ch = false; M.list.forEach(function (x) { if (!M.isRead(x)) { M.readLocal[x.id] = 1; ch = true; } });
        if (ch) { P.kvSet(key('msgread'), M.readLocal); M.badge(); }
      };
      paint();
      var off = P.on('messages', function () { if (box.isConnected) paint(); else off(); });
      M.fetch({ force: true }).then(function () { if (box.isConnected) paint(); });
    });
  };
  M.reply = function (replyTo, text) {
    var r = { id: 'R' + P.uid(), replyTo: replyTo, text: text, at: new Date().toISOString() };
    return P.kvGet(key('msgout')).then(function (q) {
      q = (q || []).concat([r]); M._pend = q;
      M.list = M.list.filter(function (x) { return !x.pending; }).concat(M.pendingAsMsgs());
      return P.kvSet(key('msgout'), q);
    }).then(function () { return M.fetch({ force: true }); }).then(function () {
      return P.kvGet(key('msgout')).then(function (q) { M._pend = q || []; if (!M._pend.length) P.toast('Reply sent ✓', 'ok'); else P.toast('Saved. Your reply will be sent when you are online.'); });
    });
  };
  /* while the app is open, look for new messages every few minutes */
  setInterval(function () { if (isLearner() && document.visibilityState === 'visible' && P.state.online !== false) M.fetch(); }, 3 * 60000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && isLearner()) M.fetch(); });


  /* ---------- v1.8.3: automatic notices (made on the phone, so they work offline and right on time) ---------- */
  M.auto = [];
  function autoCfg() { var a = P.state.settings.autoNotices || {}; return { tests: a.tests !== false, closing: a.closing !== false, survey: a.survey !== false, mins: Number(a.closingMins) || 60 }; }
  var fmt = function (iso) { return iso ? P.fmtWhen(new Date(iso)) : ''; };
  M.goTo = function (go) {
    var x = String(go).split(':');
    if (x[0] === 'test') { var A = P.state.assessments.find(function (a) { return a.id === x[1]; }); if (A && P.subjNow() !== P.subjOf(A)) P.setSubj(P.subjOf(A)); P.go('assess', { id: x[1] }); }
    else if (x[0] === 'survey' && P.Survey) P.Survey.answerLearner(x[1]);
  };
  M.autoScan = function () {
    if (!isLearner() || M._scanning) return Promise.resolve();
    var cfg = autoCfg(); if (!cfg.tests && !cfg.closing && !cfg.survey) return Promise.resolve();
    var raw = P.state.students.find(function (x) { return x.lrn === sess().lrn; }); if (!raw) return Promise.resolve();
    M._scanning = true;
    var now = P.now(), nowIso = now.toISOString(), first;
    return M.load().then(function () { return Promise.all([P.kvGet(key('autoseen')), P.kvGet('surveys-done:' + raw.lrn)].concat(P.subjects().map(function (sj) { return P.getProgress(P.stuFor(raw, sj).pk || raw.lrn); }))); }).then(function (a) {
      var seen = a[0], svDone = a[1] || {}, pgs = a.slice(2), add = [];
      first = !seen; seen = seen || {};
      var note = function (k, o) { if (seen[k]) return; seen[k] = nowIso; if (first) return; add.push(Object.assign({ id: 'auto-' + k.replace(/[^\w-]/g, '_'), at: nowIso, from: 'auto', kind: 'auto' }, o)); };
      P.subjects().forEach(function (sj, i) {
        var st = P.stuFor(raw, sj), pg = pgs[i] || {}, res = pg.results || {}, nm = P.hasFil() ? ' (' + P.subjName(sj) + ')' : '';
        P.state.assessments.forEach(function (A) {
          var g = P.retestGrant(A, st);
          if (P.subjOf(A) !== sj || !(A.open || (g && g.until)) || !(P.forLearner(A, st) || g)) return;
          if (res[A.id] && !g) return;
          if (g && res[A.id] && res[A.id].completedAt > (g.at || '')) return;
          var state = P.testState(A, now, st), w = P.testWin(A, st), tag = A.id + (g ? '-rt' + (g.at || '') : '') + '-' + (w.opensIso || '') + '-' + sj;
          if (cfg.tests && !g && state === 'soon') note('new-' + tag, { title: 'New test' + nm, text: '“' + A.title + '” opens ' + fmt(w.opensIso) + '. Make sure your phone is charged and you have the app ready.' });
          if (cfg.tests && !g && state === 'open') { seen['new-' + tag] = seen['new-' + tag] || nowIso; note('open-' + tag, { title: 'Test is open' + nm, text: '“' + A.title + '” is open now' + (w.closesIso ? ' until ' + fmt(w.closesIso) : '') + '. Take it now.', go: 'test:' + A.id, goLabel: 'Take the test' }); }
          if (cfg.closing && state === 'open' && w.closesIso) {
            var left = (new Date(w.closesIso) - now) / 6e4;
            var justOpened = add.some(function (m) { return m.id === 'auto-' + ('open-' + tag).replace(/[^\w-]/g, '_'); });
            if (justOpened && left > 0 && left <= cfg.mins) seen['close-' + tag + '-' + w.closesIso] = nowIso; // the 'open' notice already says until when
            if (left > 0 && left <= cfg.mins) note('close-' + tag + '-' + w.closesIso, { title: 'Test closes soon' + nm, text: '“' + A.title + '” closes ' + fmt(w.closesIso) + ' (in about ' + Math.max(1, Math.round(left)) + ' min). You have not taken it yet.', go: 'test:' + A.id, goLabel: 'Take the test' });
          }
        });
      });
      if (cfg.survey && P.Survey) P.Survey.openFor('learner').forEach(function (sv) { if (!svDone[sv.id]) note('sv-' + sv.id, { title: 'Survey', text: 'Please answer “' + sv.title + '”. It takes only a few minutes and helps improve the program.', go: 'survey:' + sv.id, goLabel: 'Answer the survey' }); });
      if (first) return P.kvSet(key('autoseen'), seen); // first time on this phone: remember what is already there, no flood of old notices
      if (!add.length) return P.kvSet(key('autoseen'), seen);
      M.auto = (M.auto || []).concat(add).slice(-30);
      M.list = M.list.filter(function (m) { return m.kind !== 'auto'; }).concat(M.auto);
      return Promise.all([P.kvSet(key('autoseen'), seen), P.kvSet(key('autonotes'), M.auto)]).then(function () { M.badge(); notify(add); P.emit('messages'); });
    }).catch(function () { }).then(function () { M._scanning = false; });
  };
  setInterval(function () { if (isLearner()) M.autoScan(); }, 60000);
  document.addEventListener('visibilitychange', function () { if (isLearner()) setTimeout(M.autoScan, 1500); });
  P.on('sync', function () { if (isLearner() && !P.state.syncing) setTimeout(M.autoScan, 800); });
  P.on('retest', function () { setTimeout(M.autoScan, 500); });
  /* ---------- shared: who a message reaches ---------- */
  P.msgReaches = function (to, s) {
    to = to || {};
    if ((to.lrns || []).indexOf(s.lrn) >= 0) return true;
    if (!(to.all || (to.secs || []).indexOf(s.section) >= 0)) return false;
    return !(to.levels || []).length || to.levels.indexOf(s.level) >= 0;
  };
})();
