/* SVG-графіки без бібліотек: стовпчики, кільце, кругова шкала прогресу. */
'use strict';
var A = window.A || (window.A = {});

(function () {
  function niceMax(v) {
    if (v <= 0) return 1;
    var p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  }
  function short(v) {
    if (v >= 1e6) return A.num(v / 1e6, 1) + 'м';
    if (v >= 1e3) return A.num(v / 1e3, v >= 1e4 ? 0 : 1) + 'т';
    return A.num(v);
  }

  /* data: [{label, total, key}] ; highlight: key стовпчика, що виділяється */
  A.bars = function (data, highlight) {
    var W = 340, H = 170, pl = 34, pb = 22, pt = 14, n = data.length || 1;
    var max = niceMax(Math.max.apply(null, data.map(function (d) { return d.total; }).concat([0])));
    var bw = (W - pl) / n, out = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Графік витрат">';
    for (var g = 0; g <= 2; g++) {
      var y = pt + (H - pt - pb) * (1 - g / 2);
      out += '<line x1="' + pl + '" x2="' + W + '" y1="' + y + '" y2="' + y + '" class="grid"/><text x="' + (pl - 6) + '" y="' + (y + 4) + '" class="ax" text-anchor="end">' + short(max * g / 2) + '</text>';
    }
    data.forEach(function (d, i) {
      var h = (H - pt - pb) * d.total / max, x = pl + i * bw + bw * 0.18, w = bw * 0.64, y = H - pb - h;
      var r = Math.min(5, w / 2, h / 2);
      out += '<g><title>' + A.esc(d.label) + ': ' + A.money(d.total) + '</title>';
      if (h > 0.5) out += '<path class="bar' + (d.key === highlight ? ' hi' : '') + '" d="M' + x + ',' + (H - pb) + 'V' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + 'V' + (H - pb) + 'Z"/>';
      if (n <= 12 || i % 2 === 0) out += '<text x="' + (x + w / 2) + '" y="' + (H - 6) + '" class="ax" text-anchor="middle">' + A.esc(d.label) + '</text>';
      out += '</g>';
    });
    return out + '</svg>';
  };

  /* parts: [{color, total}] */
  A.donut = function (parts, centerTop, centerBottom) {
    var total = parts.reduce(function (s, p) { return s + p.total; }, 0), R = 52, C = 2 * Math.PI * R, off = 0;
    var out = '<svg class="donut" viewBox="0 0 140 140" role="img" aria-label="Структура витрат"><circle cx="70" cy="70" r="' + R + '" class="track"/>';
    if (total > 0) parts.forEach(function (p) {
      var len = C * p.total / total, gap = parts.length > 1 ? Math.min(2, len / 3) : 0;
      out += '<circle cx="70" cy="70" r="' + R + '" fill="none" stroke="' + p.color + '" stroke-width="18" stroke-dasharray="' + Math.max(0, len - gap) + ' ' + C + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 70 70)"/>';
      off += len;
    });
    out += '<text x="70" y="68" text-anchor="middle" class="d-big">' + A.esc(centerTop || '') + '</text><text x="70" y="86" text-anchor="middle" class="d-sm">' + A.esc(centerBottom || '') + '</text>';
    return out + '</svg>';
  };

  A.ring = function (frac, status, label, sub) {
    var R = 46, C = 2 * Math.PI * R, f = Math.max(0, Math.min(1, frac == null ? 0 : frac));
    return '<svg class="ring ' + A.STATUS[status].c + '" viewBox="0 0 110 110"><circle cx="55" cy="55" r="' + R + '" class="track"/>' +
      '<circle cx="55" cy="55" r="' + R + '" class="val" stroke-dasharray="' + (C * f) + ' ' + C + '" transform="rotate(-90 55 55)"/>' +
      '<text x="55" y="56" text-anchor="middle" class="r-big">' + A.esc(label) + '</text><text x="55" y="74" text-anchor="middle" class="r-sm">' + A.esc(sub || '') + '</text></svg>';
  };
})();
