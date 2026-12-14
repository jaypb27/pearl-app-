/* PEARL App v1.8 — Paper answer sheets (OMR): print bubble sheets for learners without phones, then read them
   from a phone photo or a scanner image. No extra library: four black corner squares give the position and angle,
   a strip of 64 black/white boxes carries the learner's LRN, the test or lessons, and a check code.

   Sheet coordinates are millimetres on an A4 page (210 × 297). */
(function () {
  'use strict';
  var P = window.P, esc = P.esc;
  var O = P.OMR = {};
  var FID = 8, FIDS = [[14, 14], [196, 14], [196, 283], [14, 283]]; // centres: top-left, top-right, bottom-right, bottom-left
  var STRIP = { x: 25, y: [45, 51], cell: 4.4, pitch: 5 };
  var GRID = { y0: 66, dy: 7, x0: 20, dx: 43, rows: 30, cols: 4, bub: 5, bx: 12, bpitch: 6.5 };
  O.MAX_ITEMS = GRID.rows * GRID.cols;

  /* ---------- the code on the sheet: 40-bit LRN + 16-bit sheet code + 8-bit CRC ---------- */
  function crc8(bits) { var c = 0xA5; /* non-zero start: a blank strip (all zeros) can never pass */ for (var i = 0; i < bits.length; i++) { var fb = ((c >> 7) & 1) ^ bits[i]; c = (c << 1) & 0xFF; if (fb) c ^= 0x07; } return c; }
  function toBits(n, len) { var out = []; for (var i = len - 1; i >= 0; i--) out.push(Math.floor(n / Math.pow(2, i)) % 2); return out; }
  function fromBits(b) { var n = 0; for (var i = 0; i < b.length; i++) n = n * 2 + b[i]; return n; }
  O.encode = function (lrn, code) {
    var n = Number(String(lrn).replace(/\D/g, '')) || 0;
    var bits = toBits(n, 40).concat(toBits(code & 0xFFFF, 16));
    return bits.concat(toBits(crc8(bits), 8));
  };
  O.decode = function (bits) {
    if (!bits || bits.length !== 64) return null;
    var body = bits.slice(0, 56); if (crc8(body) !== fromBits(bits.slice(56))) return null;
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
  O.layout = function (spec) {
    var out = [];
    if (spec.kind === 'daily') {
      for (var d = 0; d < spec.nDays; d++) for (var q = 0; q < 5; q++) out.push({ col: d % 4, row: Math.floor(d / 4) * 7 + q + 1, label: (q + 1) + '', day: spec.startDay + d, q: q, head: q === 0 ? 'Day ' + (spec.startDay + d) : '' });
    } else {
      for (var i = 0; i < spec.n; i++) out.push({ col: Math.floor(i / GRID.rows), row: i % GRID.rows, label: (i + 1) + '', i: i });
    }
    out.forEach(function (p) { p.x = GRID.x0 + p.col * GRID.dx; p.y = GRID.y0 + p.row * GRID.dy; });
    return out;
  };
  O.bubbleAt = function (p, k) { return [p.x + GRID.bx + k * GRID.bpitch, p.y]; };

  /* ---------- printing ---------- */
  O.pageHtml = function (o) { // o: { st, title, sub, lines:[], code, lay, nOpts, extras, demoFill }
    var h = '<div class="omr-page">';
    FIDS.forEach(function (c) { h += '<i class="omr-fid" style="left:' + (c[0] - FID / 2) + 'mm;top:' + (c[1] - FID / 2) + 'mm"></i>'; });
    var s = P.state.settings, st = o.st;
    h += '<div class="omr-head"><div class="omr-sch">' + esc(s.schoolName || '') + ' · ' + esc(s.appName || '') + ' Paper Answer Sheet</div>' +
      '<div class="omr-title">' + esc(o.title) + '</div>' + (o.sub ? '<div class="omr-sub">' + esc(o.sub) + '</div>' : '') +
      '<div class="omr-who"><b>' + esc(P.name(st)) + '</b> <span>LRN ' + esc(st.lrn) + ' · ' + esc(st.section || '') + '</span></div></div>';
    var bits = O.encode(st.lrn, o.code);
    h += '<div class="omr-striplbl" style="left:' + (STRIP.x - 13) + 'mm;top:' + (STRIP.y[0] + 2) + 'mm">ID<br>code</div>';
    bits.forEach(function (b, i) { var r = Math.floor(i / 32), c = i % 32; h += '<i class="omr-bit' + (b ? ' on' : '') + '" style="left:' + (STRIP.x + c * STRIP.pitch) + 'mm;top:' + STRIP.y[r] + 'mm"></i>'; });
    h += '<div class="omr-inst" style="top:' + (STRIP.y[1] + 6) + 'mm">Shade ONE circle per number completely with a dark pen or pencil. Do not write on the ID code or the black squares.</div>';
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
  O.print = function (pages, title) {
    var ov = document.createElement('div'); ov.className = 'omr-ov';
    ov.innerHTML = '<div class="omr-bar"><b class="grow">' + esc(title) + ' · ' + pages.length + ' page' + (pages.length === 1 ? '' : 's') + '</b><span class="small">Print on A4 at 100% (actual size). Shade with a dark pen.</span><button class="btn gold sm" data-p>🖨 Print</button><button class="btn sm" style="background:#fff;color:var(--brand)" data-c>Close</button></div><div class="omr-pages">' + pages.join('') + '</div>';
    var pg = document.createElement('style'); pg.textContent = '@page{size:A4;margin:0}'; // only while the sheets are open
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
    var sc = Math.min(1, maxDim / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
    var w = Math.round((img.naturalWidth || img.width) * sc), h = Math.round((img.naturalHeight || img.height) * sc);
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
  function findCorners(G) {
    var m = darkMask(G), all = blobs(m, G.w, G.h), md = Math.min(G.w, G.h);
    var c = all.filter(function (b) {
      var bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1, ar = bw / bh;
      return bw > md * 0.012 && bh > md * 0.012 && bw < md * 0.12 && bh < md * 0.12 && ar > 0.6 && ar < 1.65 && b.n / (bw * bh) > 0.72;
    });
    if (c.length < 4) return null;
    var amax = Math.max.apply(null, c.map(function (b) { return b.n; }));
    c = c.filter(function (b) { return b.n >= amax * 0.35; }).map(function (b) { return { x: b.sx / b.n, y: b.sy / b.n, n: b.n }; });
    if (c.length < 4) return null;
    var pick = function (f) { return c.slice().sort(function (a, b) { return f(a) - f(b); })[0]; };
    var tl = pick(function (p) { return p.x + p.y; }), br = pick(function (p) { return -(p.x + p.y); }), tr = pick(function (p) { return -(p.x - p.y); }), bl = pick(function (p) { return -(p.y - p.x); });
    var q = [tl, tr, br, bl];
    if (new Set(q).size < 4) return null;
    var area = Math.abs((tr.x - bl.x) * (br.y - tl.y) - (br.x - tl.x) * (tr.y - bl.y)) / 2;
    if (area < G.w * G.h * 0.08) return null;
    return q;
  }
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
  /* read one image: returns { ok, lrn, code, info, marks:[[darkness per option]], overlay } or { ok:false, error } */
  O.read = function (img, specFor) {
    var G = grayOf(img, 1700), q = findCorners(G);
    if (!q) return { ok: false, error: 'The four black corner squares were not found. Take the photo from straight above, with the whole sheet inside the picture and good light.' };
    var firstErr = null;
    for (var rot = 0; rot < 4; rot++) {
      var dst = [q[rot % 4], q[(rot + 1) % 4], q[(rot + 2) % 4], q[(rot + 3) % 4]];
      var H = homography(FIDS, dst), S = sampler(G, H);
      var ink = (S(14, 14, 2) + S(196, 14, 2) + S(196, 283, 2) + S(14, 283, 2)) / 4;
      var paper = [S(20, 58, 1.5), S(190, 58, 1.5), S(105, 290, 1.5), S(4, 150, 1.5), S(206, 150, 1.5), S(105, 4.5, 1.5)].sort(function (a, b) { return b - a; })[1];
      if (paper - ink < 25) continue;
      var dark = function (x, y, r) { return Math.max(0, Math.min(1, (paper - S(x, y, r)) / (paper - ink))); };
      var bits = []; for (var i = 0; i < 64; i++) { var r0 = Math.floor(i / 32), cc = i % 32; bits.push(dark(STRIP.x + cc * STRIP.pitch + STRIP.cell / 2, STRIP.y[r0] + STRIP.cell / 2, 1.3) > 0.5 ? 1 : 0); }
      var dec = O.decode(bits); if (!dec) continue;
      var spec = specFor(dec); if (!spec || spec.error) { firstErr = firstErr || { ok: false, error: (spec && spec.error) || 'This sheet is not for a test or lesson in this app.', lrn: dec.lrn }; continue; }
      var marks = spec.lay.map(function (p) { var arr = []; for (var k = 0; k < spec.nOpts; k++) { var c = O.bubbleAt(p, k); arr.push(dark(c[0], c[1], 1.55)); } return arr; });
      return { ok: true, lrn: dec.lrn, code: dec.code, spec: spec, marks: marks, overlay: drawOverlay(G, H, spec, marks) };
    }
    if (firstErr) return firstErr;
    return { ok: false, error: 'The ID code could not be read. Make sure the strip of small black boxes is clear (not folded, covered or written on) and try another photo.' };
  };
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
  function drawOverlay(G, H, spec, marks) {
    var cv = document.createElement('canvas'), sc = Math.min(1, 900 / Math.max(G.w, G.h)); cv.width = Math.round(G.w * sc); cv.height = Math.round(G.h * sc);
    var cx = cv.getContext('2d'); cx.drawImage(G.canvas, 0, 0, cv.width, cv.height);
    var picks = O.pick(marks);
    spec.lay.forEach(function (p, i) {
      var pk = picks[i];
      for (var k = 0; k < spec.nOpts; k++) {
        var c = O.bubbleAt(p, k), pt = H(c[0], c[1]), L = 'ABCDE'.charAt(k);
        var on = pk.a === L || (pk.cands && pk.cands.indexOf(L) >= 0);
        if (!on) continue;
        cx.beginPath(); cx.arc(pt[0] * sc, pt[1] * sc, 6, 0, 7); cx.lineWidth = 2.5; cx.strokeStyle = pk.why === 'multiple' ? '#E5484D' : '#16A34A'; cx.stroke();
      }
    });
    FIDS.forEach(function (f) { var pt = H(f[0], f[1]); cx.beginPath(); cx.arc(pt[0] * sc, pt[1] * sc, 9, 0, 7); cx.lineWidth = 3; cx.strokeStyle = '#2563EB'; cx.stroke(); });
    return cv;
  }
})();
