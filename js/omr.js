/* PEARL App v1.8 — Paper answer sheets (OMR): print bubble sheets for learners without phones, then read them
   from a phone photo, a scanner image, or the live camera. No extra library: four black corner squares give the position
   and angle, a strip of 64 black/white boxes carries the learner's LRN, the test or lessons, and a check code.

   v1.9: two formats. F1 = one full A4 page (the original sheet, unchanged). F2 = a compact card (A6 design) printed
   4 per A4 page, or 2 per page (enlarged). Each card has its own corner squares and ID code, so one photo or scan of a
   page reads every card on it. Coordinates are millimetres in each format's own frame. */
(function () {
  'use strict';
  var P = window.P, esc = P.esc;
  var O = P.OMR = {};
  var F1 = { id: 1, W: 210, H: 297, FID: 8, FIDS: [[14, 14], [196, 14], [196, 283], [14, 283]], crc: 0xA5,
    STRIP: { x: 25, rows: [45, 51], per: 32, cell: 4.4, pitch: 5, r: 1.3 },
    GRID: { y0: 66, dy: 7, x0: 20, dx: 43, rows: 30, cols: 4, bub: 5, bx: 12, bpitch: 6.5, r: 1.55 }, daysPer: 8,
    paperPts: [[20, 58], [190, 58], [105, 290], [4, 150], [206, 150], [105, 4.5]], inkR: 2 };
  var F2 = { id: 2, W: 105, H: 148.5, FID: 7, FIDS: [[9, 9], [96, 9], [96, 139.5], [9, 139.5]], crc: 0x5A,
    STRIP: { x: 18.5, rows: [24.6, 29, 33.4, 37.8], per: 16, cell: 3.6, pitch: 4.4, r: 1.0 },
    GRID: { y0: 48, dy: 5.2, x0: 10, dx: 29.5, rows: 17, cols: 3, bub: 3.8, bx: 7, bpitch: 4.6, r: 1.15 }, daysPer: 6,
    paperPts: [[16, 44.5], [89, 44.5], [52, 145.5], [3, 75], [102, 75], [52, 3]], inkR: 1.8 };
  O.F = { 1: F1, 2: F2 };
  var FID = F1.FID, FIDS = F1.FIDS, STRIP = F1.STRIP, GRID = F1.GRID; // the original names (format 1)
  O.MAX_ITEMS = GRID.rows * GRID.cols;
  O.MAX_CARD = F2.GRID.rows * F2.GRID.cols;
  var fmtOf = function (f) { return f && f.id ? f : O.F[f] || F1; };

  /* ---------- the code on the sheet: 40-bit LRN + 16-bit sheet code + 8-bit CRC ---------- */
  function crc8(bits, init) { var c = init == null ? 0xA5 : init; /* non-zero start: a blank strip (all zeros) can never pass; each format has its own start */ for (var i = 0; i < bits.length; i++) { var fb = ((c >> 7) & 1) ^ bits[i]; c = (c << 1) & 0xFF; if (fb) c ^= 0x07; } return c; }
  function toBits(n, len) { var out = []; for (var i = len - 1; i >= 0; i--) out.push(Math.floor(n / Math.pow(2, i)) % 2); return out; }
  function fromBits(b) { var n = 0; for (var i = 0; i < b.length; i++) n = n * 2 + b[i]; return n; }
  O.encode = function (lrn, code, fmt) {
    var n = Number(String(lrn).replace(/\D/g, '')) || 0;
    var bits = toBits(n, 40).concat(toBits(code & 0xFFFF, 16));
    return bits.concat(toBits(crc8(bits, fmtOf(fmt).crc), 8));
  };
  O.decode = function (bits, fmt) {
    if (!bits || bits.length !== 64) return null;
    var body = bits.slice(0, 56); if (crc8(body, fmtOf(fmt).crc) !== fromBits(bits.slice(56))) return null;
    var lrn = fromBits(bits.slice(0, 40)); if (!lrn) return null;
    return { lrn: lrn, code: fromBits(bits.slice(40, 56)) };
  };
  function hash15(s) { var h = 7; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 131 + s.charCodeAt(i)) % 32749; return h; }
  O.codeTest = function (A) { return hash15(A.id) & 0x7FFF; }; // top bit 0 = test
  O.codeDaily = function (subj, level, startDay, nDays) { // top bit 1 = daily quizzes
    return 0x8000 | ((subj === 'fil' ? 1 : 0) << 14) | (Math.max(0, P.LEVELS.indexOf(level)) << 12) | ((startDay & 63) << 3) | ((nDays - 1) & 7);
  };
  O.parseCode = function (code) {
    if (code & 0x8000) return { kind: 'daily', subj: (code >> 14) & 1 ? 'fil' : 'en', level: P.LEVELS[(code >> 12) & 3], startDay: (code >> 3) & 63, nDays: (code & 7) + 1 };
    var c = code & 0x7FFF, tests = P.state.assessments.filter(function (A) { return O.codeTest(A) === c; });
    return { kind: 'test', tests: tests, A: tests[0] || null };
  };

  /* ---------- which items go on a sheet, and where ---------- */
  O.testItems = function (A) { return P.assessmentItems(A).filter(function (it) { return it.type === 'mcq'; }); };
  O.testExtras = function (A) { return P.assessmentItems(A).filter(function (it) { return it.type !== 'mcq'; }); };
  O.dailyLessons = function (st, subj, level, startDay, nDays) {
    var all = P.lessonsFor(level, subj, st && st.grade);
    var out = []; for (var d = startDay; d < startDay + nDays; d++) { var L = all.find(function (x) { return Number(x.day) === d; }); if (L) out.push(L); }
    return out;
  };
  // positions: tests fill the columns top to bottom; daily quizzes put each day in its own block of 5 rows
  O.layout = function (spec, fmt) {
    var F = fmtOf(fmt || spec.fmt), G = F.GRID, out = [];
    if (spec.kind === 'daily') {
      var per = F.id === 2 ? 2 : 4, blk = F.id === 2 ? 6 : 7; // blocks per column (card) / columns (page)
      for (var d = 0; d < spec.nDays; d++) for (var q = 0; q < 5; q++) {
        if (F.id === 2) out.push({ col: Math.floor(d / per), row: (d % per) * blk + q + 1, label: (q + 1) + '', day: spec.startDay + d, q: q, head: q === 0 ? 'Day ' + (spec.startDay + d) : '' });
        else out.push({ col: d % 4, row: Math.floor(d / 4) * 7 + q + 1, label: (q + 1) + '', day: spec.startDay + d, q: q, head: q === 0 ? 'Day ' + (spec.startDay + d) : '' });
      }
    } else if (F.id === 2) {
      var cols = Math.max(1, Math.ceil(spec.n / G.rows)), rows = Math.ceil(spec.n / cols); // balanced columns
      for (var i = 0; i < spec.n; i++) out.push({ col: Math.floor(i / rows), row: i % rows, label: (i + 1) + '', i: i });
    } else {
      for (var j = 0; j < spec.n; j++) out.push({ col: Math.floor(j / G.rows), row: j % G.rows, label: (j + 1) + '', i: j });
    }
    out.forEach(function (p) { p.x = G.x0 + p.col * G.dx; p.y = G.y0 + p.row * G.dy; });
    return out;
  };
  O.bubbleAt = function (p, k, fmt) { var G = fmtOf(fmt).GRID; return [p.x + G.bx + k * G.bpitch, p.y]; };

  /* ---------- printing ---------- */
  O.pageHtml = function (o) { // o: { st, title, sub, lines:[], code, lay, nOpts, extras, demoFill }
    var h = '<div class="omr-page">';
    FIDS.forEach(function (c) { h += '<i class="omr-fid" style="left:' + (c[0] - FID / 2) + 'mm;top:' + (c[1] - FID / 2) + 'mm"></i>'; });
    var s = P.state.settings, st = o.st;
    h += '<div class="omr-head"><div class="omr-sch">' + esc(s.schoolName || '') + ' · ' + esc(s.appName || '') + ' Paper Answer Sheet</div>' +
      '<div class="omr-title">' + esc(o.title) + '</div>' + (o.sub ? '<div class="omr-sub">' + esc(o.sub) + '</div>' : '') +
      '<div class="omr-who"><b>' + esc(P.name(st)) + '</b> <span>LRN ' + esc(st.lrn) + ' · ' + esc(st.section || '') + '</span></div></div>';
    var bits = O.encode(st.lrn, o.code);
    h += '<div class="omr-striplbl" style="left:' + (STRIP.x - 13) + 'mm;top:' + (STRIP.rows[0] + 2) + 'mm">ID<br>code</div>';
    bits.forEach(function (b, i) { var r = Math.floor(i / 32), c = i % 32; h += '<i class="omr-bit' + (b ? ' on' : '') + '" style="left:' + (STRIP.x + c * STRIP.pitch) + 'mm;top:' + STRIP.rows[r] + 'mm"></i>'; });
    h += '<div class="omr-inst" style="top:' + (STRIP.rows[1] + 6) + 'mm">Shade ONE circle per number completely with a dark pen or pencil. Do not write on the ID code or the black squares.</div>';
    o.lay.forEach(function (p, idx) {
      if (p.head) h += '<div class="omr-dayhd" style="left:' + p.x + 'mm;top:' + (p.y - 6.4) + 'mm">' + esc(p.head) + '</div>';
      h += '<div class="omr-num" style="left:' + (p.x - 2) + 'mm;top:' + (p.y - 2.2) + 'mm">' + esc(p.label) + '</div>';
      for (var k = 0; k < (p.nOpts || o.nOpts); k++) {
        var c = O.bubbleAt(p, k), fill = o.demoFill && o.demoFill[idx] === 'ABCDE'.charAt(k);
        h += '<i class="omr-bub' + (fill ? ' fill' : '') + '" style="left:' + (c[0] - GRID.bub / 2) + 'mm;top:' + (c[1] - GRID.bub / 2) + 'mm">' + 'ABCDE'.charAt(k) + '</i>';
      }
    });
    var maxRow = Math.max.apply(null, o.lay.map(function (p) { return p.row; }).concat([0]));
    var yb = GRID.y0 + (maxRow + 1) * GRID.dy + 4;
    if (o.extras && o.extras.length && yb < 262) h += '<div class="omr-extra" style="top:' + yb + 'mm">' + o.extras + '</div>';
    h += '<div class="omr-foot">' + esc(P.name(st)) + ' · ' + esc(o.title) + '</div>';
    return h + '</div>';
  };
  O.cardHtml = function (o) { // a compact card (format 2), 105 × 148.5 mm
    var F = F2, G = F.GRID, S = F.STRIP, st = o.st, s = P.state.settings;
    var h = '<div class="omr-card">';
    F.FIDS.forEach(function (c) { h += '<i class="omr-fid" style="width:' + F.FID + 'mm;height:' + F.FID + 'mm;left:' + (c[0] - F.FID / 2) + 'mm;top:' + (c[1] - F.FID / 2) + 'mm"></i>'; });
    h += '<div class="oc-head"><div class="oc-sch">' + esc(s.schoolName || '') + '</div><div class="oc-title">' + esc(o.title) + '</div>' +
      '<div class="oc-who"><b>' + esc(P.name(st)) + '</b></div><div class="oc-lrn">LRN ' + esc(st.lrn) + ' · ' + esc(st.section || '') + (o.sub ? ' · ' + esc(o.sub) : '') + '</div></div>';
    var bits = O.encode(st.lrn, o.code, F);
    bits.forEach(function (b, i) { var r = Math.floor(i / S.per), c = i % S.per; h += '<i class="omr-bit oc-bit' + (b ? ' on' : '') + '" style="left:' + (S.x + c * S.pitch) + 'mm;top:' + S.rows[r] + 'mm"></i>'; });
    h += '<div class="oc-inst" style="top:' + (S.rows[3] + S.cell + 0.6) + 'mm">Shade ONE circle per number with a dark pen. Do not write on the boxes above.</div>';
    o.lay.forEach(function (p, idx) {
      if (p.head) h += '<div class="oc-dayhd" style="left:' + p.x + 'mm;top:' + (p.y - 4.8) + 'mm">' + esc(p.head) + '</div>';
      h += '<div class="oc-num" style="left:' + (p.x - 1.5) + 'mm;top:' + (p.y - 1.8) + 'mm">' + esc(p.label) + '</div>';
      for (var k = 0; k < (p.nOpts || o.nOpts); k++) {
        var c = O.bubbleAt(p, k, F), fill = o.demoFill && o.demoFill[idx] === 'ABCDE'.charAt(k);
        h += '<i class="omr-bub oc-bub' + (fill ? ' fill' : '') + '" style="left:' + (c[0] - G.bub / 2) + 'mm;top:' + (c[1] - G.bub / 2) + 'mm">' + 'ABCDE'.charAt(k) + '</i>';
      }
    });
    if (o.extras) h += '<div class="oc-extra">' + o.extras + '</div>';
    return h + '</div>';
  };
  // put cards on A4 pages: 4 per page (2 × 2, actual size) or 2 per page (side by side on a landscape page, enlarged ×1.41)
  O.cardPages = function (cards, perPage) {
    var out = [], n = perPage === 2 ? 2 : 4;
    for (var i = 0; i < cards.length; i += n) {
      var grp = cards.slice(i, i + n);
      out.push('<div class="omr-page ' + (n === 2 ? 'oc-land two' : 'four') + '">' + grp.map(function (c, k) { return '<div class="oc-slot s' + k + '">' + c + '</div>'; }).join('') + '<i class="oc-cut v"></i>' + (n === 4 ? '<i class="oc-cut h"></i>' : '') + '</div>');
    }
    return out;
  };
  O.print = function (pages, title) {
    var ov = document.createElement('div'); ov.className = 'omr-ov';
    ov.innerHTML = '<div class="omr-bar"><b class="grow">' + esc(title) + ' · ' + pages.length + ' page' + (pages.length === 1 ? '' : 's') + '</b><span class="small">Print on A4 at 100% (actual size). Shade with a dark pen.</span><button class="btn gold sm" data-p>🖨 Print</button><button class="btn sm" style="background:#fff;color:var(--brand)" data-c>Close</button></div><div class="omr-pages">' + pages.join('') + '</div>';
    var pg = document.createElement('style'); pg.textContent = '@page{size:A4;margin:0}@page land{size:A4 landscape;margin:0}'; // only while the sheets are open
    document.head.appendChild(pg); document.body.appendChild(ov); document.body.classList.add('omr-printing');
    ov.querySelector('[data-p]').onclick = function () { window.print(); };
    ov.querySelector('[data-c]').onclick = function () { ov.remove(); pg.remove(); document.body.classList.remove('omr-printing'); };
    return ov;
  };

  /* ---------- reading an image ---------- */
  function loadImage(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () { res(im); setTimeout(function () { URL.revokeObjectURL(url); }, 2000); };
      im.onerror = function () { rej(new Error('Could not open this image. Use a JPG or PNG photo/scan.')); };
      im.src = url;
    });
  }
  O.loadImage = loadImage;
  function grayOf(img, maxDim) {
    var iw = img.videoWidth || img.naturalWidth || img.width, ih = img.videoHeight || img.naturalHeight || img.height;
    var sc = Math.min(1, maxDim / Math.max(iw, ih));
    var w = Math.round(iw * sc), h = Math.round(ih * sc);
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0, w, h);
    var d = cx.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h);
    for (var i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
    return { g: g, w: w, h: h, canvas: cv };
  }
  function darkMask(G) { // adaptive threshold with a large window (bigger than a corner square)
    var w = G.w, h = G.h, g = G.g, I = new Float64Array((w + 1) * (h + 1));
    for (var y = 0; y < h; y++) { var row = 0; for (var x = 0; x < w; x++) { row += g[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row; } }
    var R = Math.max(15, Math.round(Math.min(w, h) / 9)), m = new Uint8Array(w * h);
    for (y = 0; y < h; y++) {
      var y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1);
      for (x = 0; x < w; x++) {
        var x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1);
        var s = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0], mean = s / ((x1 - x0) * (y1 - y0));
        m[y * w + x] = g[y * w + x] < mean * 0.62 && g[y * w + x] < 150 ? 1 : 0;
      }
    }
    return m;
  }
  function blobs(m, w, h) { // connected dark regions
    var lab = new Int32Array(w * h), out = [], stack = new Int32Array(w * h);
    for (var i = 0; i < m.length; i++) {
      if (!m[i] || lab[i]) continue;
      var id = out.length + 1, sp = 0, b = { n: 0, sx: 0, sy: 0, x0: 1e9, y0: 1e9, x1: -1, y1: -1 };
      stack[sp++] = i; lab[i] = id;
      while (sp) {
        var p = stack[--sp], px = p % w, py = (p - px) / w;
        b.n++; b.sx += px; b.sy += py; if (px < b.x0) b.x0 = px; if (px > b.x1) b.x1 = px; if (py < b.y0) b.y0 = py; if (py > b.y1) b.y1 = py;
        if (px > 0 && m[p - 1] && !lab[p - 1]) { lab[p - 1] = id; stack[sp++] = p - 1; }
        if (px < w - 1 && m[p + 1] && !lab[p + 1]) { lab[p + 1] = id; stack[sp++] = p + 1; }
        if (py > 0 && m[p - w] && !lab[p - w]) { lab[p - w] = id; stack[sp++] = p - w; }
        if (py < h - 1 && m[p + w] && !lab[p + w]) { lab[p + w] = id; stack[sp++] = p + w; }
      }
      out.push(b);
    }
    return out;
  }
  /* candidate corner squares: solid, square-ish dark blobs of similar size */
  function cornerCands(G) {
    var m = darkMask(G), all = blobs(m, G.w, G.h), md = Math.min(G.w, G.h);
    var c = all.filter(function (b) {
      var bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1, ar = bw / bh;
      return bw > Math.max(6, md * 0.008) && bh > Math.max(6, md * 0.008) && bw < md * 0.2 && bh < md * 0.2 && ar > 0.6 && ar < 1.65 && b.n / (bw * bh) > 0.72;
    });
    if (c.length < 4) return [];
    var areas = c.map(function (b) { return b.n; }).sort(function (x, y) { return y - x; }), ref = areas[3];
    return c.filter(function (b) { return b.n >= ref * 0.4; }).map(function (b) { return { x: b.sx / b.n, y: b.sy / b.n, n: b.n }; }).slice(0, 60);
  }
  /* corner squares → sheets. For every ordered pair of candidates (one side of a sheet, clockwise), predict the other two
     corners and look for them; each match is checked by reading the ID code, so stray marks never count. */
  function findQuads(C, G) {
    var out = [], md = Math.min(G.w, G.h), ratio = 1.48; // frame height ÷ width: 269/182 (page) ≈ 130.5/87 (card)
    var near = function (x, y, tol, a) { var best = null, bd = tol * tol; for (var i = 0; i < C.length; i++) { var p = C[i]; if (p === a) continue; var d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (d < bd) { bd = d; best = p; } } return best; };
    for (var i = 0; i < C.length; i++) for (var j = 0; j < C.length; j++) {
      if (i === j) continue;
      var a = C[i], b = C[j], vx = b.x - a.x, vy = b.y - a.y, L = Math.sqrt(vx * vx + vy * vy);
      if (L < md * 0.12) continue;
      if (Math.max(a.n, b.n) > Math.min(a.n, b.n) * 2.6) continue;
      var ux = -vy * ratio, uy = vx * ratio; // clockwise: from top-left → top-right, down is +90°
      var c = near(b.x + ux, b.y + uy, L * 0.26, a); if (!c || c === a) continue; // perspective: allow a wide guess for the 3rd corner…
      var d = near(a.x + c.x - b.x, a.y + c.y - b.y, L * 0.2, b); // …then the 4th follows from the other three
      if (!d || c === d || d === a || d === b) continue;
      out.push([a, b, c, d]);
    }
    return out;
  }
  function readQuad(G, q, F, specFor) {
    var H = homography(F.FIDS, q), S = sampler(G, H);
    var ink = (S(F.FIDS[0][0], F.FIDS[0][1], F.inkR) + S(F.FIDS[1][0], F.FIDS[1][1], F.inkR) + S(F.FIDS[2][0], F.FIDS[2][1], F.inkR) + S(F.FIDS[3][0], F.FIDS[3][1], F.inkR)) / 4;
    var paper = F.paperPts.map(function (p) { return S(p[0], p[1], 1.5); }).sort(function (x, y) { return y - x; })[1];
    if (paper - ink < 25) return null;
    var dark = function (x, y, r) { return Math.max(0, Math.min(1, (paper - S(x, y, r)) / (paper - ink))); };
    var T = F.STRIP, bits = [], fuzzy = 0;
    for (var i = 0; i < 64; i++) { var r0 = Math.floor(i / T.per), cc = i % T.per, v = dark(T.x + cc * T.pitch + T.cell / 2, T.rows[r0] + T.cell / 2, T.r); if (v > 0.3 && v < 0.7) fuzzy++; bits.push(v > 0.5 ? 1 : 0); }
    if (fuzzy > 10) return null; // not a real ID strip here
    var dec = O.decode(bits, F); if (!dec) return null;
    var spec = specFor(dec, F);
    if (!spec || spec.error) return { ok: false, error: (spec && spec.error) || 'This sheet is not for a test or lesson in this app.', lrn: dec.lrn, code: dec.code, fmt: F.id };
    var marks = spec.lay.map(function (p) { var arr = []; for (var k = 0; k < spec.nOpts; k++) { var c = O.bubbleAt(p, k, F); arr.push(dark(c[0], c[1], F.GRID.r)); } return arr; });
    return { ok: true, lrn: dec.lrn, code: dec.code, fmt: F.id, spec: spec, marks: marks, H: H, quad: q };
  }
  /* every sheet / card in one image: [{ ok, lrn, code, fmt, spec, marks, overlay }] (errors for codes that were read but not usable) */
  O.readAll = function (src, specFor, opt) {
    opt = opt || {};
    var G = src.g ? src : grayOf(src, opt.maxDim || 1700), C = cornerCands(G), quads = findQuads(C, G), out = [], used = new Set(), seen = {};
    quads.forEach(function (q) {
      if (q.some(function (p) { return used.has(p); })) return;
      [F1, F2].some(function (F) {
        var r = readQuad(G, q, F, specFor); if (!r) return false;
        var k = r.lrn + ':' + r.code + ':' + r.fmt; if (seen[k]) return true; seen[k] = 1;
        q.forEach(function (p) { used.add(p); });
        out.push(r); return true;
      });
    });
    var good = out.filter(function (r) { return r.ok; });
    if (!opt.noOverlay) good.forEach(function (r) { r.overlay = drawOverlay(G, r.H, r.spec, r.marks, fmtOf(r.fmt), good.length > 1 ? r.quad : null); });
    out.G = G; out.cands = C.length;
    return out;
  };
  O.overlay = function (G, r, crop) { return drawOverlay(G, r.H, r.spec, r.marks, fmtOf(r.fmt), crop ? r.quad : null); };
  O.gray = grayOf; O._dbg = { cands: cornerCands, quads: findQuads, readQuad: readQuad };
  /* one image → the first sheet (kept for older callers) */
  O.read = function (img, specFor) {
    var all = O.readAll(img, specFor), ok = all.filter(function (r) { return r.ok; });
    if (ok.length) return ok[0];
    if (all.length) return all[0];
    if (all.cands < 4) return { ok: false, error: 'The four black corner squares were not found. Take the photo from straight above, with the whole sheet inside the picture and good light.' };
    return { ok: false, error: 'The ID code could not be read. Make sure the strip of small black boxes is clear (not folded, covered or written on) and try another photo.' };
  };
  function homography(src, dst) { // 4 points → 3×3 matrix (src mm → dst px)
    var A = [], b = [];
    for (var i = 0; i < 4; i++) {
      var x = src[i][0], y = src[i][1], u = dst[i].x, v = dst[i].y;
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    for (var c = 0; c < 8; c++) { // Gaussian elimination
      var mx = c; for (var r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[mx][c])) mx = r;
      var t = A[c]; A[c] = A[mx]; A[mx] = t; t = b[c]; b[c] = b[mx]; b[mx] = t;
      for (r = 0; r < 8; r++) { if (r === c) continue; var f = A[r][c] / A[c][c]; for (var k = c; k < 8; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
    }
    var hv = b.map(function (v, i) { return v / A[i][i]; });
    return function (x, y) { var d = hv[6] * x + hv[7] * y + 1; return [(hv[0] * x + hv[1] * y + hv[2]) / d, (hv[3] * x + hv[4] * y + hv[5]) / d]; };
  }
  function sampler(G, H) {
    var px = function (x, y) { var ix = Math.max(0, Math.min(G.w - 2, x)), iy = Math.max(0, Math.min(G.h - 2, y)), x0 = Math.floor(ix), y0 = Math.floor(iy), fx = ix - x0, fy = iy - y0, g = G.g, w = G.w;
      return g[y0 * w + x0] * (1 - fx) * (1 - fy) + g[y0 * w + x0 + 1] * fx * (1 - fy) + g[(y0 + 1) * w + x0] * (1 - fx) * fy + g[(y0 + 1) * w + x0 + 1] * fx * fy; };
    return function (mx, my, r) { // mean grey inside a circle of radius r mm
      var s = 0, n = 0;
      for (var a = -2; a <= 2; a++) for (var c = -2; c <= 2; c++) { if (a * a + c * c > 5) continue; var p = H(mx + a * r / 2.2, my + c * r / 2.2); s += px(p[0], p[1]); n++; }
      return s / n;
    };
  }
  /* choose answers from the darkness of each bubble */
  O.pick = function (marks) {
    return marks.map(function (arr) {
      var idx = arr.map(function (v, k) { return [v, k]; }).sort(function (a, b) { return b[0] - a[0]; });
      var top = idx[0], second = idx[1] || [0, -1];
      if (top[0] < 0.38) return { a: '', why: 'blank' };
      if (second[0] > 0.38 && top[0] - second[0] < 0.22) return { a: '', why: 'multiple', cands: idx.filter(function (x) { return x[0] > 0.38; }).map(function (x) { return 'ABCDE'.charAt(x[1]); }) };
      return { a: 'ABCDE'.charAt(top[1]), why: top[0] < 0.55 ? 'light' : '' };
    });
  };
  function drawOverlay(G, H, spec, marks, F, quad) {
    F = F || F1;
    var x0 = 0, y0 = 0, x1 = G.w, y1 = G.h;
    if (quad) { // several cards in one image: show just this card
      var xs = quad.map(function (p) { return p.x; }), ys = quad.map(function (p) { return p.y; }), pad = (Math.max.apply(null, xs) - Math.min.apply(null, xs)) * 0.1;
      x0 = Math.max(0, Math.min.apply(null, xs) - pad); y0 = Math.max(0, Math.min.apply(null, ys) - pad); x1 = Math.min(G.w, Math.max.apply(null, xs) + pad); y1 = Math.min(G.h, Math.max.apply(null, ys) + pad);
    }
    var cw = x1 - x0, ch = y1 - y0, cv = document.createElement('canvas'), sc = Math.min(1.6, 900 / Math.max(cw, ch)); cv.width = Math.round(cw * sc); cv.height = Math.round(ch * sc);
    var cx = cv.getContext('2d'); cx.drawImage(G.canvas, x0, y0, cw, ch, 0, 0, cv.width, cv.height);
    var P2 = function (x, y) { var pt = H(x, y); return [(pt[0] - x0) * sc, (pt[1] - y0) * sc]; };
    var picks = O.pick(marks), rad = Math.max(4, Math.abs(P2(F.GRID.bpitch, 0)[0] - P2(0, 0)[0]) * 0.55);
    spec.lay.forEach(function (p, i) {
      var pk = picks[i];
      for (var k = 0; k < spec.nOpts; k++) {
        var c = O.bubbleAt(p, k, F), pt = P2(c[0], c[1]), L = 'ABCDE'.charAt(k);
        var on = pk.a === L || (pk.cands && pk.cands.indexOf(L) >= 0);
        if (!on) continue;
        cx.beginPath(); cx.arc(pt[0], pt[1], rad, 0, 7); cx.lineWidth = 2.5; cx.strokeStyle = pk.why === 'multiple' ? '#E5484D' : '#16A34A'; cx.stroke();
      }
    });
    F.FIDS.forEach(function (f) { var pt = P2(f[0], f[1]); cx.beginPath(); cx.arc(pt[0], pt[1], rad * 1.6, 0, 7); cx.lineWidth = 3; cx.strokeStyle = '#2563EB'; cx.stroke(); });
    return cv;
  }
})();
