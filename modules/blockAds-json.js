// Generic handler for Loon v2 rewrite actions converted to Surge.
// $argument is JSON: {op, expr, enable_arg}
(function () {
  var cfg = {};
  try { cfg = JSON.parse($argument || '{}'); } catch (e) {}
  // enable switch passed via argument template is already substituted by Surge in expr if present;
  // if cfg.enable === 'false', skip.
  if (cfg.enable === 'false' || cfg.enable === false) { $done({}); return; }
  var body = $response ? $response.body : '';
  function parseArgs(s) {
    // expr like ("data", {}) or (`...`) or ("json", `...`)
    return Function('"use strict";return [' + s.slice(1, -1) + '];')();
  }
  function setPath(obj, path, val) {
    var parts = path.replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean);
    var cur = obj;
    for (var i = 0; i < parts.length - 1; i++) {
      if (cur[parts[i]] == null) cur[parts[i]] = /^\d+$/.test(parts[i + 1]) ? [] : {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = val;
  }
  function delPath(obj, path) {
    var parts = path.replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean);
    var cur = obj;
    for (var i = 0; i < parts.length - 1; i++) { if (cur == null) return; cur = cur[parts[i]]; }
    if (cur) delete cur[parts[parts.length - 1]];
  }
  // Minimal jq subset used by blockAds: del(.a.b), .a |= map(select(.x | test("re";"i") | not)),
  // .a |= map(select(.x == "y")), .a = value, .a |= . + {...} fallback: leave unchanged.
  function applyJq(obj, expr) {
    expr.split('|').map(function (s) { return s.trim(); }).forEach(function () {});
    var m;
    if ((m = expr.match(/^del\((\.[\w.\[\]]+)\)$/))) { delPath(obj, m[1].slice(1)); return obj; }
    // path |= map(select(.field | test("re"; "i") | not)) possibly nested .a |= map(.b |= map(...))
    var filterRe = /(\.[\w.]+)\s*\|=\s*map\(select\((\.[\w.]+)\s*\|\s*test\("([^"]+)"(?:;\s*"i")?\)\s*\|\s*not\)\)/g;
    var changed = false;
    while ((m = filterRe.exec(expr))) {
      changed = true;
      (function (path, field, pat) {
        var parts = path.slice(1).split('.'); var cur = obj;
        for (var i = 0; i < parts.length - 1; i++) cur = cur && cur[parts[i]];
        var key = parts[parts.length - 1];
        if (cur && Array.isArray(cur[key])) {
          var re = new RegExp(pat, 'i'); var f = field.slice(1).split('.');
          cur[key] = cur[key].filter(function (item) {
            var v = item; f.forEach(function (k) { v = v && v[k]; });
            return !(typeof v === 'string' && re.test(v));
          });
        }
      })(m[1], m[2], m[3]);
    }
    if (changed) return obj;
    if ((m = expr.match(/^(\.[\w.]+)\s*\|=\s*map\(select\((\.[\w.]+)\s*==\s*"([^"]+)"\)\)$/))) {
      var parts2 = m[1].slice(1).split('.'); var cur2 = obj;
      for (var i2 = 0; i2 < parts2.length - 1; i2++) cur2 = cur2 && cur2[parts2[i2]];
      var key2 = parts2[parts2.length - 1]; var f2 = m[2].slice(1).split('.');
      if (cur2 && Array.isArray(cur2[key2])) cur2[key2] = cur2[key2].filter(function (item) {
        var v = item; f2.forEach(function (k) { v = v && v[k]; }); return v === m[3];
      });
      return obj;
    }
    if ((m = expr.match(/^(\.[\w.]+)\s*=\s*(.+)$/))) {
      try { setPath(obj, m[1].slice(1), Function('return ' + m[2])()); } catch (e) {}
      return obj;
    }
    return obj; // unsupported jq: leave unchanged
  }
  try {
    if (cfg.op === 'url_replace') {
      var t = parseArgs(cfg.expr)[0];
      var url = ($request && $request.url) || '';
      var m = cfg.pattern ? url.match(new RegExp(cfg.pattern)) : null;
      var out = String(t).replace(/\$\{urlMatch\.(\d+)\}/g, function (_, n) {
        return m && m[+n] != null ? m[+n] : '';
      }).replace(/\$\{url\}/g, url);
      $done({ url: out }); return;
    }
    if (cfg.op === 'jq_file') {
      var jqUrl = parseArgs(cfg.expr)[0];
      $httpClient.get({ url: jqUrl, timeout: 30 }, function (err, resp, data) {
        try {
          if (err || !data) { $done({}); return; }
          var o = JSON.parse(body);
          // strip jq comments, apply each top-level statement via subset impl
          var prog = String(data).replace(/^\s*#.*$/gm, '').trim();
          o = applyJq(o, prog);
          $done({ body: JSON.stringify(o) });
        } catch (e) { $done({}); }
      });
      return;
    }
    if (cfg.op === 'mock' || cfg.op === 'mock_file') {
      var a = parseArgs(cfg.expr);
      $done({ response: { status: 200, headers: { 'Content-Type': a[0] === 'json' ? 'application/json' : 'text/plain' }, body: typeof a[1] === 'string' ? a[1] : JSON.stringify(a[1]) } });
      return;
    }
    if (cfg.op === 'body_replace') {
      var b = parseArgs(cfg.expr);
      $done({ body: body.replace(b[0], b[1]) }); return;
    }
    var obj = JSON.parse(body);
    if (cfg.op === 'json_replace') {
      var c = parseArgs(cfg.expr);
      if (Array.isArray(c[0])) c[0].forEach(function (p, i) { setPath(obj, p, c[1][i]); });
      else setPath(obj, c[0], c[1]);
    } else if (cfg.op === 'json_delete') {
      var d = parseArgs(cfg.expr);
      (Array.isArray(d[0]) ? d[0] : d).forEach(function (p) { delPath(obj, p); });
    } else if (cfg.op === 'jq') {
      var e = parseArgs(cfg.expr); obj = applyJq(obj, e[0]);
    }
    $done({ body: JSON.stringify(obj) });
  } catch (err) {
    $done({});
  }
})();
