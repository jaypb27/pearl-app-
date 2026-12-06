/* PEARL App — import a test from a file (Word .docx, Excel .xlsx, .csv, .txt, .json)
 * Detects parts, passages, directions, numbered questions, choices A–D and the answer key,
 * then hands a ready test to the test builder. Works offline, no outside service.
 * Developed by Joy P. Bacala, Samal Senior High School */
(function () {
  'use strict';
  var P = window.P, esc = P.esc;
  var I = P.Import = {};

  /* ---------------- ZIP (docx/xlsx) reader using the browser's own inflater ---------------- */
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
  function inflate(bytes) {
    if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('This browser cannot open .docx/.xlsx files. Please update Chrome, or save the file as .txt or .csv.'));
    var ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter();
    w.write(bytes); w.close();
    return new Response(ds.readable).arrayBuffer().then(function (ab) { return new Uint8Array(ab); });
  }
  I.unzip = function (buf, want) {
    var b = new Uint8Array(buf), eocd = -1;
    for (var i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) if (u32(b, i) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return Promise.reject(new Error('This file is not a valid Word/Excel file.'));
    var n = u16(b, eocd + 10), off = u32(b, eocd + 16), out = {}, jobs = [];
    for (var k = 0; k < n; k++) {
      if (u32(b, off) !== 0x02014b50) break;
      var method = u16(b, off + 10), csize = u32(b, off + 20), nlen = u16(b, off + 28), xlen = u16(b, off + 30), clen = u16(b, off + 32), lho = u32(b, off + 42);
      var name = new TextDecoder().decode(b.subarray(off + 46, off + 46 + nlen));
      off += 46 + nlen + xlen + clen;
      if (want && !want.test(name)) continue;
      var start = lho + 30 + u16(b, lho + 26) + u16(b, lho + 28), data = b.subarray(start, start + csize);
      (function (name, method, data) {
        jobs.push((method === 0 ? Promise.resolve(data) : inflate(data)).then(function (x) { out[name] = new TextDecoder().decode(x); }));
      })(name, method, data);
    }
    return Promise.all(jobs).then(function () { return out; });
  };
  function unxml(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (_, d) { return String.fromCharCode(+d); }).replace(/&amp;/g, '&'); }

  /* ---------------- Word: paragraphs with list numbering and "marked" answers ---------------- */
  I.docxLines = function (files) {
    var doc = files['word/document.xml'] || '', numXml = files['word/numbering.xml'] || '';
    // list formats: numId -> abstractNumId -> level -> numFmt
    var abs = {}, nums = {};
    numXml.replace(/<w:abstractNum\b[^>]*w:abstractNumId="(\d+)"[^>]*>([\s\S]*?)<\/w:abstractNum>/g, function (_, id, body) {
      abs[id] = {}; body.replace(/<w:lvl\b[^>]*w:ilvl="(\d+)"[^>]*>([\s\S]*?)<\/w:lvl>/g, function (_, l, lb) { var f = /<w:numFmt w:val="([^"]+)"/.exec(lb), st = /<w:start w:val="(\d+)"/.exec(lb); abs[id][l] = { fmt: f ? f[1] : 'decimal', start: st ? +st[1] : 1 }; });
    });
    numXml.replace(/<w:num\b[^>]*w:numId="(\d+)"[^>]*>([\s\S]*?)<\/w:num>/g, function (_, id, body) { var a = /<w:abstractNumId w:val="(\d+)"/.exec(body); nums[id] = a ? abs[a[1]] || {} : {}; });
    // tables: one line per row, cells separated by tabs
    var body = doc.replace(/<w:tr\b[\s\S]*?<\/w:tr>/g, function (row) {
      var cells = []; row.replace(/<w:tc\b[\s\S]*?<\/w:tc>/g, function (c) { cells.push(paraTexts(c).join(' ').trim()); });
      return '<w:p><w:r><w:t>' + cells.join('\t').replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</w:t></w:r></w:p>';
    });
    var styles = {};
    (files['word/styles.xml'] || '').replace(/<w:style\b[^>]*w:styleId="([^"]+)"[^>]*>([\s\S]*?)<\/w:style>/g, function (_, id, b) { var n = /<w:numId w:val="(\d+)"/.exec(b), l = /<w:ilvl w:val="(\d+)"/.exec(b); if (n) styles[id] = { nid: n[1], lvl: l ? l[1] : '0' }; });
    var counters = {}, lines = [], opt = 0;
    body.replace(/<w:p\b[\s\S]*?<\/w:p>|<w:p\b[^>]*\/>/g, function (p) {
      var txt = paraTexts(p)[0] || '';
      var pn = /<w:numPr>([\s\S]*?)<\/w:numPr>/.exec(p), st = /<w:pStyle w:val="([^"]+)"/.exec(p), nid = null, lvl = '0';
      if (pn) { var a = /<w:numId w:val="(\d+)"/.exec(pn[1]), b = /<w:ilvl w:val="(\d+)"/.exec(pn[1]); nid = a ? a[1] : null; lvl = b ? b[1] : '0'; }
      if (!nid && st && styles[st[1]]) { nid = styles[st[1]].nid; lvl = styles[st[1]].lvl; }
      var prefix = '';
      if (nid && nid !== '0' && txt.trim()) {
        var def = (nums[nid] || {})[lvl] || { fmt: 'decimal', start: 1 }, key = nid + ':' + lvl;
        var sub = +lvl > 0 || /[2-9]$/.test(st ? st[1] : '') || /Letter/.test(def.fmt);
        if (sub) { opt++; prefix = String.fromCharCode(64 + opt) + '. '; }
        else if (/Roman/.test(def.fmt)) { counters[key] = (counters[key] || def.start - 1) + 1; prefix = roman(counters[key]) + '. '; opt = 0; }
        else if (def.fmt !== 'bullet' && def.fmt !== 'none') { counters[key] = (counters[key] || def.start - 1) + 1; prefix = counters[key] + '. '; opt = 0; }
      }
      // a run that is highlighted/underlined/bold may mark the right answer
      var runs = [], marked = 0, plain = 0;
      p.replace(/<w:r\b[\s\S]*?<\/w:r>/g, function (r) { var t = (r.match(/<w:t\b[^>]*>[\s\S]*?<\/w:t>/g) || []).join(''); if (!t.replace(/<[^>]+>/g, '').trim()) return; var m = /<w:highlight\b|<w:u w:val="(?!none)|<w:b\/>|<w:b w:val="(1|true)"|<w:shd\b[^>]*w:fill="(?!auto|FFFFFF)/i.test(r); if (m) marked++; else plain++; runs.push(r); });
      lines.push({ t: (prefix + txt).replace(/ /g, ' '), mark: marked > 0 && plain === 0 });
    });
    return lines;
  };
  function paraTexts(x) {
    var out = [];
    x.replace(/<w:p\b[\s\S]*?<\/w:p>/g, function (p) {
      var t = '';
      p.replace(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\/>/g, function (m, g) { t += g != null ? unxml(g) : (m === '<w:tab/>' ? '\t' : '\n'); });
      out.push(t);
    });
    if (!out.length) { var t2 = ''; x.replace(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g, function (_, g) { t2 += unxml(g); }); out.push(t2); }
    return out;
  }
  function roman(n) { var r = '', v = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; v.forEach(function (x) { while (n >= x[0]) { r += x[1]; n -= x[0]; } }); return r; }

  /* ---------------- Excel / CSV rows ---------------- */
  I.xlsxRows = function (files) {
    var ss = [], rows = [];
    (files['xl/sharedStrings.xml'] || '').replace(/<si>([\s\S]*?)<\/si>/g, function (_, si) { var t = ''; si.replace(/<t\b[^>]*>([\s\S]*?)<\/t>/g, function (_, g) { t += unxml(g); }); ss.push(t); });
    var sheet = files['xl/worksheets/sheet1.xml'] || files[Object.keys(files).filter(function (k) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(k); }).sort()[0]] || '';
    sheet.replace(/<row\b[^>]*>([\s\S]*?)<\/row>/g, function (_, row) {
      var r = [];
      row.replace(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, function (_, attrs, inner) {
        var ref = /r="([A-Z]+)\d+"/.exec(attrs), col = 0; if (ref) for (var i = 0; i < ref[1].length; i++) col = col * 26 + ref[1].charCodeAt(i) - 64; col = col ? col - 1 : r.length;
        var t = /t="([^"]+)"/.exec(attrs), v = /<v>([\s\S]*?)<\/v>/.exec(inner || ''), is = /<is>([\s\S]*?)<\/is>/.exec(inner || ''), val = '';
        if (t && t[1] === 's' && v) val = ss[+v[1]] || ''; else if (is) { is[1].replace(/<t\b[^>]*>([\s\S]*?)<\/t>/g, function (_, g) { val += unxml(g); }); } else if (v) val = unxml(v[1]);
        r[col] = val;
      });
      for (var j = 0; j < r.length; j++) if (r[j] == null) r[j] = '';
      rows.push(r);
    });
    return rows;
  };
  I.csvRows = function (text) {
    var rows = [], row = [], cur = '', q = false, sep = /\t/.test(text.split('\n')[0]) ? '\t' : ',';
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; continue; }
      if (c === '"') q = true; else if (c === sep) { row.push(cur); cur = ''; } else if (c === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; } else cur += c;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows;
  };
  var HEAD = { part: /^(part|section|test|sub.?test)$/i, passage: /^(passage|reading|text|selection)/i, skill: /^(skill|domain|competency|level)/i, type: /^(type|item type)$/i, q: /^(question|item|stem|questions?\/items?)$/i, ans: /^(answer|key|correct|ans)/i, pts: /^(points?|pts|score)$/i, no: /^(no\.?|#|number|item no\.?)$/i, dir: /^(directions?|instructions?)$/i };
  I.fromRows = function (rows, name) {
    rows = rows.filter(function (r) { return r.some(function (c) { return String(c || '').trim(); }); });
    var hi = rows.findIndex(function (r) { return r.some(function (c) { return HEAD.q.test(String(c).trim()); }); });
    if (hi < 0) return I.fromLines(rows.map(function (r) { return { t: r.filter(function (c) { return String(c).trim(); }).join('\t') }; }), name); // no header: treat as text
    var h = rows[hi].map(function (c) { return String(c).trim(); }), col = {}, opt = {};
    h.forEach(function (c, i) {
      if (/^(option\s*)?([A-H])$/i.test(c) || /^choice\s*([A-H])$/i.test(c)) { opt[(/([A-H])$/i.exec(c)[1]).toUpperCase()] = i; return; }
      Object.keys(HEAD).forEach(function (k) { if (col[k] == null && HEAD[k].test(c)) col[k] = i; });
    });
    var title = rows.slice(0, hi).map(function (r) { return r.filter(Boolean).join(' '); }).filter(Boolean)[0] || '';
    var A = blank(title || name), sec = null, warn = [];
    rows.slice(hi + 1).forEach(function (r, ri) {
      var g = function (k) { return col[k] != null ? String(r[col[k]] || '').trim() : ''; };
      var part = g('part') || (sec ? sec.title : 'Part I');
      if (!sec || part !== sec.title || (g('passage') && sec.items.length && g('passage') !== sec.passage)) { sec = { title: part, skill: '', passage: g('passage'), instructions: g('dir'), items: [] }; A.sections.push(sec); }
      else if (g('passage') && !sec.passage) sec.passage = g('passage');
      var q = g('q'); if (!q) return;
      var opts = Object.keys(opt).sort().map(function (L) { return String(r[opt[L]] || '').trim(); });
      while (opts.length && !opts[opts.length - 1]) opts.pop();
      var it = makeItem(q, opts, g('ans'), g('type'), g('pts'));
      var sk = skillOf(g('skill')); if (sk) it.skill = sk;
      it._n = g('no') || (sec.items.length + 1);
      sec.items.push(it);
    });
    A.sections.forEach(function (s) { var ks = s.items.map(function (i) { return i.skill || ''; }); if (ks.length && ks.every(function (k) { return k && k === ks[0]; })) { s.skill = ks[0]; s.items.forEach(function (i) { delete i.skill; }); } else if (!s.skill) s.skill = P.guessSkill(s.title) || ''; });
    return finish(A, warn);
  };
  function skillOf(x) { x = String(x || '').toLowerCase(); if (!x) return ''; if (/vocab/.test(x)) return 'vocab'; if (/literal/.test(x)) return 'literal'; if (/infer/.test(x)) return 'inferential'; if (/knowledge|construct|critical|applied|evaluat|creative/.test(x)) return 'kc'; if (/compre|reading/.test(x)) return 'rc'; if (/none|spell|fluen|writ/.test(x)) return 'none'; return ''; }

  /* ---------------- plain text / Word paragraphs parser ---------------- */
  var RX = {
    key: /^\s*(answer\s*keys?|key\s*(to|of)\s*corrections?|answers?\s*(key|sheet)?)\s*[:.]?\s*$/i,
    keyStart: /^\s*(answer\s*keys?|key\s*(to|of)\s*corrections?)\b/i,
    part: /^\s*(part|test|section|unit|sub-?test)\s+([ivxlc]+|\d{1,2}|[a-h])\b\s*[\.:\-–—)]?\s*(.*)$/i,
    roman: /^\s*([IVX]{1,5})\s*[\.\)]\s+(.{2,})$/,
    dir: /^\s*(directions?|instructions?)\s*[:.\-–]\s*(.*)$/i,
    item: /^\s*\(?(\d{1,3})\s*[\.\)]\s*(.+)$/,
    opt: /^\s*[\*✓]?\s*\(?([a-hA-H])\s*[\.\)]\s*(.+)$/,
    ans: /^\s*(ans(wer)?|key|correct\s*answer)\s*[:\-–=]\s*(.+)$/i,
    junk: /^(name|date|score|section|grade|teacher|strand|subject)\s*:|_{4,}/i
  };
  I.fromLines = function (lines, name) {
    lines = lines.map(function (l) { return typeof l === 'string' ? { t: l } : l; });
    var A = blank(''), sec = null, it = null, keyMode = false, keyPart = -1, keys = [], warn = [], titleLines = [], started = false, blankBefore = false;
    var newSec = function (title, cont) { sec = { title: title, skill: P.guessSkill(title), passage: '', instructions: '', items: [], _cont: !!cont }; A.sections.push(sec); it = null; };
    lines.forEach(function (L) {
      var raw = String(L.t || ''), t = raw.replace(/\s+$/, '');
      if (!t.trim()) { blankBefore = true; return; }
      var tt = t.trim(), m;
      if (RX.key.test(tt) || RX.keyStart.test(tt)) { keyMode = true; keyPart = -1; tt = tt.replace(RX.keyStart, '').replace(/^\s*[:.\-–]?\s*/, ''); if (RX.key.test(tt) || !/\d/.test(tt)) return; }
      if (keyMode) {
        var kp = RX.part.exec(tt), kr = !kp && RX.roman.exec(tt);
        if (kp) { keyPart++; tt = kp[3] || ''; } else if (kr && /^[A-Z\s\-–:&,]+$/.test(kr[2])) { keyPart++; tt = ''; }
        if (!tt.trim()) return;
        var x = tt.replace(/\t+/g, ' . ').replace(/\s*\.\s*\.\s*/g, '. ');
        var parts = (' ' + x).split(/(?:^|[\s,;|])(\d{1,3})\s*[\.\)\-:=]\s*/);
        for (var i = 1; i + 1 < parts.length; i += 2) { var v = parts[i + 1].trim().replace(/[,;|]\s*$/, ''); if (v) keys.push({ part: keyPart, n: +parts[i], v: v }); }
        if (parts.length < 3) { var tm = /^(\d{1,3})\s+(\S.*)$/.exec(tt); if (tm) keys.push({ part: keyPart, n: +tm[1], v: tm[2] }); }
        return;
      }
      if (!started && (RX.junk.test(tt))) return;
      var pm = RX.part.exec(tt), rm = !pm && RX.roman.exec(tt);
      if (pm || (rm && /^[A-Z0-9\s\-–:&,\/()']+$/.test(rm[2]) && rm[2].length < 80)) { started = true; newSec(tt.replace(/\s*[:.]\s*$/, '')); blankBefore = false; return; }
      if ((m = RX.dir.exec(tt))) { started = true; if (!sec) newSec('Part I'); sec.instructions = (sec.instructions ? sec.instructions + ' ' : '') + (m[2] || ''); if (!sec.skill) sec.skill = P.guessSkill(m[2]); blankBefore = false; return; }
      if ((m = RX.ans.exec(tt)) && it) { setAns(it, m[3].trim()); return; }
      var im = RX.item.exec(tt);
      if (im) {
        started = true; if (!sec) newSec('Part I');
        var rest = im[2];
        var inl = splitInlineOpts(rest);
        it = { _n: +im[1], q: inl.q, opts: inl.opts, type: 'mcq', pts: 1 };
        var pt = /\((\d+)\s*(pts?|points?)\)/i.exec(it.q); if (pt) { it.pts = +pt[1]; it.q = it.q.replace(pt[0], '').trim(); }
        sec.items.push(it); blankBefore = false; return;
      }
      var om = RX.opt.exec(tt);
      if (om && it && (it.opts.length || /^[aA]$/.test(om[1]))) {
        var letter = om[1].toUpperCase(), idx = letter.charCodeAt(0) - 65;
        if (idx === it.opts.length || (idx < 8 && idx > it.opts.length - 1)) {
          var more = splitInlineOpts(letter + '. ' + om[2], true);
          var list = more.opts.length ? more.opts : [om[2]];
          list.forEach(function (o) { var mk = /^\*|\*$|\(correct\)|✓/i.test(o) || (/^\s*\*/.test(t)); o = o.replace(/^\*|\*$|\(correct\)|✓/gi, '').trim(); if (mk && list.length === 1) it.ans = String.fromCharCode(65 + it.opts.length); it.opts.push(o); });
          if (L.mark) (it._marked = it._marked || []).push(String.fromCharCode(64 + it.opts.length));
          blankBefore = false; return;
        }
      }
      // ordinary text
      if (!sec && !A.sections.length && tt.length < 100 && !blankBefore === !blankBefore) { if (!RX.junk.test(tt)) titleLines.push(tt); return; } // heading block before Part I / item 1
      started = true;
      if (!sec) newSec('Part I');
      if (it && !it.opts.length && !blankBefore && tt.length < 200) { it.q += ' ' + tt; return; } // question continues on the next line
      if (it && (it.opts.length || blankBefore) && tt.length >= 60) { newSec(sec.title.replace(/\s*\(cont\.\)$/, '') + ' (cont.)', true); sec.skill = A.sections[A.sections.length - 2].skill; }
      if (!it) { sec.passage = (sec.passage ? sec.passage + (blankBefore ? '\n\n' : ' ') : '') + tt; blankBefore = false; return; }
      blankBefore = false;
    });
    if (!A.sections.length) throw new Error('No numbered questions were found. Number each question (1., 2., …) and letter the choices (A., B., C., D.). See the format tips.');
    A.title = titleLines.filter(function (x) { return /test|exam|quiz|assessment|evaluation/i.test(x); })[0] || titleLines[titleLines.length - 1] || name || 'Imported test';
    A.type = blank(A.title).type;
    A.sections.forEach(function (s, i) { if (!s.items.length && A.sections[i + 1]) { var n2 = A.sections[i + 1]; n2.passage = s.passage + (n2.passage ? '\n\n' + n2.passage : ''); n2.instructions = n2.instructions || s.instructions; if (n2._cont) { n2.title = s.title; n2._cont = s._cont; } s._drop = 1; } });
    A.sections = A.sections.filter(function (s) { return !s._drop; });
    // answer key
    var all = []; A.sections.forEach(function (s, si) { s.items.forEach(function (x) { all.push({ si: si, x: x }); }); });
    if (keys.length) {
      var realSecs = A.sections.map(function (s, i) { return s._cont || !s.items.length ? null : i; }).filter(function (i) { return i != null; });
      var nums = all.map(function (o) { return o.x._n; }), unique = nums.length === new Set(nums).size, kParts = Math.max.apply(null, keys.map(function (k) { return k.part; }));
      keys.forEach(function (k, ki) {
        var target = null;
        if (kParts >= 0 && k.part >= 0 && realSecs.length > 1) {
          var from = realSecs[k.part], to = realSecs[k.part + 1] != null ? realSecs[k.part + 1] : A.sections.length;
          target = all.find(function (o) { return o.si >= from && o.si < to && o.x._n === k.n; });
        } else if (unique) target = all.find(function (o) { return o.x._n === k.n; });
        else target = all[ki];
        if (target && !target.x.ans) setAns(target.x, k.v);
      });
    }
    all.forEach(function (o) { var x = o.x; if (!x.ans && x._marked && x._marked.length === 1) x.ans = x._marked[0]; });
    A.sections.forEach(function (s) {
      var tf = /true\s*(or|\/)\s*false|modified true/i.test(s.title + ' ' + s.instructions), essay = /essay|explain|discuss|reflection|paragraph/i.test(s.title + ' ' + s.instructions);
      s.items = s.items.map(function (x) { return finalize(x, tf, essay); });
    });
    return finish(A, warn);
  };
  function splitInlineOpts(s, startsWithOpt) {
    var parts = String(s).split(/\s+(?=\(?[A-Ha-h][\.\)]\s)/), q = [], opts = [], letters = [];
    parts.forEach(function (p, i) {
      var m = /^\(?([A-Ha-h])[\.\)]\s+(.*)$/.exec(p.trim());
      if (m && (i > 0 || startsWithOpt)) { opts.push(m[2].trim()); letters.push(m[1].toUpperCase()); }
      else if (!opts.length) q.push(p); else opts[opts.length - 1] += ' ' + p;
    });
    var first = letters[0] ? letters[0].charCodeAt(0) : 65, seq = letters.every(function (L, k) { return L.charCodeAt(0) === first + k; });
    if (!seq || (!startsWithOpt && (opts.length < 2 || letters[0] !== 'A'))) return { q: String(s).trim(), opts: [] };
    return { q: q.join(' ').trim(), opts: opts };
  }
  function setAns(x, v) {
    v = String(v).trim().replace(/[.;,]+$/, '');
    var nOpt = (x.opts || []).length;
    if (/^[TtFf]$/.test(v) && nOpt < (v.toUpperCase() === 'T' ? 20 : 6)) { x.ans = /^t$/i.test(v) ? 'TRUE' : 'FALSE'; return; }
    if (/^[A-Ha-h]$/.test(v)) { x.ans = v.toUpperCase(); return; }
    if (/^\(?[A-Ha-h]\)?[\.\)]?\s/.test(v) && (x.opts || []).length) { x.ans = v.trim().charAt(v.trim().charAt(0) === '(' ? 1 : 0).toUpperCase(); return; }
    if (/^(t|true|tama)$/i.test(v)) { x.ans = 'TRUE'; return; }
    if (/^(f|false|mali)$/i.test(v)) { x.ans = 'FALSE'; return; }
    var oi = (x.opts || []).findIndex(function (o) { return o.toLowerCase() === v.toLowerCase(); });
    if (oi >= 0) { x.ans = String.fromCharCode(65 + oi); return; }
    x.ans = v;
  }
  function finalize(x, tf, essay) {
    var out = { id: 'q' + P.uid(), q: x.q.replace(/\s+/g, ' ').trim(), pts: Number(x.pts) || 1 };
    if (x.skill) out.skill = x.skill;
    if (x.opts && x.opts.length >= 2) { out.type = 'mcq'; out.opts = x.opts; out.ans = /^[A-H]$/.test(x.ans || '') ? x.ans : ''; return out; }
    if (tf || x.ans === 'TRUE' || x.ans === 'FALSE') { out.type = 'mcq'; out.opts = ['True', 'False']; out.ans = x.ans === 'TRUE' ? 'A' : x.ans === 'FALSE' ? 'B' : ''; return out; }
    if (essay || (!x.ans && out.pts > 1)) { out.type = 'essay'; if (out.pts === 1) out.pts = 5; if (x.ans) out.keywords = x.ans; return out; }
    out.type = 'short'; if (x.ans) out.accept = x.ans.split(/\s*[\/;]\s*|\s+or\s+/i).join(', ');
    return out;
  }
  function makeItem(q, opts, ans, type, pts) {
    var x = { q: q, opts: opts, pts: Number(pts) || 1 }; if (ans) setAns(x, ans);
    var t = String(type || '').toLowerCase();
    if (/essay|paragraph/.test(t)) return finalize(Object.assign(x, { opts: [] }), false, true);
    if (/true|t\/f/.test(t)) return finalize(Object.assign(x, { opts: [] }), true, false);
    if (/short|identif|fill/.test(t)) return finalize(Object.assign(x, { opts: [] }), false, false);
    if (/spell/.test(t)) return { id: 'q' + P.uid(), type: 'spelling', q: q || 'Listen and spell the word.', word: ans || '', pts: x.pts };
    if (/oral|fluen|read aloud/.test(t)) return { id: 'q' + P.uid(), type: 'oral', q: q, pts: Number(pts) || 10 };
    return finalize(x, false, false);
  }
  function blank(title) {
    var t = String(title || '').trim(), lt = t.toLowerCase();
    var type = /post/.test(lt) ? 'post' : /pre/.test(lt) ? 'pre' : /relevel/.test(lt) ? 'releveling' : /long quiz|monthly|quiz/.test(lt) ? 'monthly' : /exam|periodical|summative|term/.test(lt) ? 'exam' : 'pre';
    return { id: '', title: t, type: type, levels: ['ALL'], grades: ['ALL'], open: false, passPct: P.state.settings.passPct || 75, timeMin: 0, instructions: '', sections: [] };
  }
  function finish(A, warn) {
    A.sections = A.sections.filter(function (s) { return s.items.length || s.passage; });
    // a passage-only section is joined to the next section
    for (var i = 0; i < A.sections.length - 1; i++) if (!A.sections[i].items.length) { A.sections[i + 1].passage = A.sections[i].passage + (A.sections[i + 1].passage ? '\n\n' + A.sections[i + 1].passage : ''); if (!A.sections[i + 1].instructions) A.sections[i + 1].instructions = A.sections[i].instructions; if (/\(cont\.\)/.test(A.sections[i + 1].title)) A.sections[i + 1].title = A.sections[i].title; A.sections.splice(i, 1); i--; }
    A.sections.forEach(function (s) {
      delete s._cont;
      if (s.instructions) { s.passage = s.passage ? 'Directions: ' + s.instructions + '\n\n' + s.passage : ''; if (!s.passage) s.title = s.title + ' — ' + s.instructions.slice(0, 160); }
      delete s.instructions;
      s.items.forEach(function (x) { delete x._n; delete x._marked; });
    });
    var items = P.assessmentItems(A), mc = items.filter(function (x) { return x.type === 'mcq'; }), noKey = [];
    items.forEach(function (x, i) { if ((x.type === 'mcq' && !x.ans) || (x.type === 'short' && !x.accept)) noKey.push(i + 1); });
    if (noKey.length) warn.push('No answer found for item' + (noKey.length > 1 ? 's ' : ' ') + compress(noKey) + '. Set the answers in the builder' + (noKey.some(function (n) { return items[n - 1].type === 'short'; }) ? ' (short answers without a key are checked by the teacher)' : '') + '.');
    var bad = mc.filter(function (x) { return x.opts.length < 3 && x.opts[0] !== 'True'; }); if (bad.length) warn.push(bad.length + ' multiple-choice item(s) have fewer than 3 choices — please check them.');
    return { A: A, warn: warn, stats: { items: items.length, mcq: mc.length, keyed: mc.filter(function (x) { return x.ans; }).length, essay: items.filter(function (x) { return x.type === 'essay'; }).length, short: items.filter(function (x) { return x.type === 'short'; }).length, parts: A.sections.length } };
  }
  function compress(ns) { var out = [], s = ns[0], p = ns[0]; for (var i = 1; i <= ns.length; i++) { if (ns[i] === p + 1) { p = ns[i]; continue; } out.push(s === p ? s : s + '–' + p); s = p = ns[i]; } return out.join(', '); }

  /* ---------------- read any supported file ---------------- */
  I.parseFile = function (file) {
    var name = String(file.name || ''), base = name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
    var ext = (/\.([a-z0-9]+)$/i.exec(name) || [])[1] || '';
    ext = ext.toLowerCase();
    if (ext === 'pdf' || ext === 'doc' || ext === 'xls') return Promise.reject(new Error('.' + ext + ' files cannot be read here. In Word or Google Docs, use File → Save as / Download → Word (.docx) — or Excel (.xlsx) for spreadsheets — then import again.'));
    var ab = file.arrayBuffer ? file.arrayBuffer() : new Response(file).arrayBuffer();
    return ab.then(function (buf) {
      if (ext === 'docx') return I.unzip(buf, /^word\/(document|numbering|styles)\.xml$/).then(function (f) { return I.fromLines(I.docxLines(f), base); });
      if (ext === 'xlsx') return I.unzip(buf, /^xl\/(sharedStrings\.xml|worksheets\/sheet\d+\.xml)$/).then(function (f) { return I.fromRows(I.xlsxRows(f), base); });
      var text = new TextDecoder().decode(new Uint8Array(buf)).replace(/^﻿/, '');
      if (ext === 'json' || /^\s*\{/.test(text)) { var A = JSON.parse(text); if (A.assessment) A = A.assessment; if (!A.sections) throw new Error('This JSON file is not a PEARL test.'); A.id = ''; A.open = false; return finish(A, []); }
      if (ext === 'csv' || ext === 'tsv') return I.fromRows(I.csvRows(text), base);
      return I.fromLines(text.split(/\r?\n/), base);
    });
  };
  I.parseText = function (text) {
    var rows = text.split(/\r?\n/);
    if (rows[0] && /\t/.test(rows[0]) && rows.slice(0, 3).some(function (r) { return /\bquestion\b/i.test(r); })) return I.fromRows(I.csvRows(text), 'Pasted test');
    return I.fromLines(rows, 'Pasted test');
  };
  I.template = function () {
    var rows = [
      ['Part', 'Skill', 'Passage', 'No.', 'Type', 'Question', 'A', 'B', 'C', 'D', 'Answer', 'Points'],
      ['Part I. Vocabulary', 'Vocabulary', '', '1', 'Multiple choice', 'What does "verify" mean?', 'To forget', 'To check if something is true', 'To share quickly', 'To argue', 'B', '1'],
      ['Part II. Reading Comprehension', 'Literal', 'Many people see news on the internet every day. Sometimes, this news is not true...', '2', 'Multiple choice', 'According to the text, why do people trust false news quickly?', 'It is short', 'It matches their feelings', 'It is old', 'It has pictures', 'B', '1'],
      ['Part II. Reading Comprehension', 'Inferential', '', '3', 'Multiple choice', 'Why is seeing the same false story many times dangerous?', 'It feels real', 'It is boring', 'It is funny', 'It is long', 'A', '1'],
      ['Part II. Reading Comprehension', 'Knowledge Construction', '', '4', 'Multiple choice', 'A classmate shares a shocking post. What should you do first?', 'Share it', 'Check the facts', 'Ignore school', 'Delete your account', 'B', '1'],
      ['Part III. Short answer', 'Literal', '', '5', 'Short answer', 'Give one way to check if news is true.', '', '', '', '', 'check the source / ask a teacher / compare news sites', '1'],
      ['Part IV. Essay', 'Knowledge Construction', '', '6', 'Essay', 'In 3–5 sentences, explain why we should check information before sharing it.', '', '', '', '', 'check, true, share, harm', '5']
    ];
    var csv = '﻿' + rows.map(function (r) { return r.map(function (c) { return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'PEARL-test-template.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500);
  };

  /* ---------------- dialog ---------------- */
  I.dialog = function (openBuilder) {
    var res = null;
    var m = P.modal('Import a test from a file', '<div class="note info small" style="margin-top:0"><b>Word (.docx)</b>, <b>Excel (.xlsx)</b>, <b>CSV</b>, <b>text</b> or a PEARL <b>.json</b> test. The app finds the parts, passages, numbered questions, choices A–D and the answer key by itself.</div>' +
      '<div class="field"><label class="f">Choose the file</label><input class="in" type="file" id="impf" accept=".docx,.xlsx,.csv,.tsv,.txt,.json"></div>' +
      '<details><summary class="small"><b>…or paste the text of the test</b></summary><textarea class="in" id="impt" style="min-height:140px;margin-top:6px" placeholder="Part I. Vocabulary&#10;Directions: Choose the letter of the correct answer.&#10;1. What does &quot;verify&quot; mean?&#10;A. To forget&#10;B. To check if something is true&#10;C. To share&#10;D. To argue&#10;&#10;Answer Key&#10;1. B"></textarea><button class="btn soft sm" id="imptb" style="margin-top:6px">Read the pasted text</button></details>' +
      '<details style="margin-top:8px"><summary class="small"><b>Format tips</b> (for best results)</summary><ul class="small"><li>Start each part with <b>Part I</b>, <b>Test II</b>, <b>Section A</b> or <b>I. VOCABULARY</b>. Words like Vocabulary, Literal, Inferential, Knowledge Construction or Comprehension in the title set the skill.</li><li>Number the questions <b>1.</b> <b>2.</b> … and letter the choices <b>A.</b> <b>B.</b> <b>C.</b> <b>D.</b> (Word automatic numbering works too).</li><li>Answers: an <b>Answer Key</b> at the end (<i>1. B 2. C …</i> or a table), or <i>Answer: B</i> under a question, or an <b>*</b> before the right choice, or the right choice highlighted/bold in Word.</li><li>A paragraph before the questions becomes the reading passage of that part.</li><li>Items with no choices become short-answer (with a key) or essay items.</li><li>PDF? Open it in Word or Google Docs and save as .docx first.</li></ul><button class="btn ghost sm" id="imptpl">⬇ Download the Excel/CSV template</button></details>' +
      '<div id="impres" style="margin-top:12px"></div>', { wide: true, foot: '<button class="btn ghost" data-x>Cancel</button><button class="btn soft" id="impb" disabled>Review in the test builder</button><button class="btn" id="imps" disabled>Save test now</button>' });
    var show = function (r) {
      res = r; var s = r.stats, A = r.A;
      m.querySelector('#impres').innerHTML = '<div class="card flat" style="background:#F6FFF9;border-color:#BFE9CF"><b>✓ ' + esc(A.title) + '</b><div class="small" style="margin-top:4px">' + s.parts + ' part(s) · <b>' + s.items + '</b> items (' + s.mcq + ' multiple choice' + (s.short ? ', ' + s.short + ' short answer' : '') + (s.essay ? ', ' + s.essay + ' essay' : '') + ') · answer key found for <b>' + s.keyed + ' of ' + s.mcq + '</b> multiple-choice items</div></div>' +
        (r.warn.length ? '<div class="note small" style="margin-top:8px">' + r.warn.map(esc).join('<br>') + '</div>' : '') +
        '<div class="tbl-wrap" style="margin-top:8px"><table class="tbl"><tr><th>Part</th><th>Skill</th><th class="c">Items</th><th>Passage</th><th>First item</th></tr>' + A.sections.map(function (sec) { var f = sec.items[0] || {}; return '<tr><td><b>' + esc(sec.title) + '</b></td><td>' + esc(sec.skill ? P.skillName(sec.skill) : '—') + '</td><td class="c">' + sec.items.length + '</td><td class="small">' + (sec.passage ? esc(sec.passage.slice(0, 70)) + '…' : '—') + '</td><td class="small">' + esc(String(f.q || '').slice(0, 70)) + (f.type === 'mcq' ? ' <span class="chip ' + (f.ans ? 'ok' : 'warn') + '">' + (f.ans ? 'key ' + esc(f.ans) : 'no key') + '</span>' : ' <span class="chip gray">' + esc(f.type || '') + '</span>') + '</td></tr>'; }).join('') + '</table></div>' +
        '<p class="tiny muted">The test is saved <b>closed</b> (not yet open to learners). Review it, set its type, levels and opening time, then tick “Open to learners”.</p>';
      m.querySelector('#impb').disabled = false; m.querySelector('#imps').disabled = false;
    };
    var fail = function (e) { res = null; m.querySelector('#impres').innerHTML = '<div class="note small" style="border-left-color:var(--bad)"><b>Could not read this test.</b><br>' + esc(e.message || e) + '</div>'; m.querySelector('#impb').disabled = true; m.querySelector('#imps').disabled = true; };
    m.querySelector('#impf').onchange = function () { var f = this.files[0]; if (!f) return; m.querySelector('#impres').innerHTML = '<p class="small muted">Reading ' + esc(f.name) + '…</p>'; I.parseFile(f).then(show).catch(fail); };
    m.querySelector('#imptb').onclick = function () { try { show(I.parseText(m.querySelector('#impt').value)); } catch (e) { fail(e); } };
    m.querySelector('#imptpl').onclick = I.template;
    m.querySelector('#impb').onclick = function () { if (!res) return; m.close(); openBuilder(res.A); };
    m.querySelector('#imps').onclick = function (e) {
      if (!res) return; P.busy(e.target, true);
      P.api('saveAssessment', { assessment: res.A }).then(function () { return P.pull(); }).then(function () { m.close(); P.toast('Test imported ✓ (' + res.stats.items + ' items). It is closed until you open it.', 'ok'); P.rerender && P.rerender(); }).catch(function (err) { P.busy(e.target, false); P.toast(err.message, 'bad'); });
    };
  };
})();
