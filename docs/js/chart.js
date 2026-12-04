/* Прості SVG-графіки без бібліотек: лінійний (прогрес вправи) і стовпчиковий (тижні). */
(function () {
  const App = (window.App = window.App || {});

  App.chart = {
    /** points: [{x: label, y: number, hi?: bool}] */
    line(el, points, opts) {
      opts = opts || {};
      const W = el.clientWidth || 320, H = el.clientHeight || 220;
      if (points.length === 0) { el.innerHTML = '<div class="chart-empty">Ще немає даних</div>'; return; }
      const m = { l: 40, r: 16, t: 22, b: 28 };
      const ys = points.map(p => p.y);
      let lo = Math.min(...ys), hi = Math.max(...ys);
      if (lo === hi) { lo = lo * 0.9; hi = hi * 1.1 || 1; }
      const pad = (hi - lo) * 0.15; lo = Math.max(0, lo - pad); hi = hi + pad;
      const step = nice((hi - lo) / 4);
      lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
      const X = i => m.l + (points.length === 1 ? (W - m.l - m.r) / 2 : (i * (W - m.l - m.r)) / (points.length - 1));
      const Y = v => m.t + (H - m.t - m.b) * (1 - (v - lo) / (hi - lo));
      let g = '';
      for (let v = lo; v <= hi + 1e-9; v += step) {
        g += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" class="grid"/>' +
          '<text x="' + (m.l - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end" class="axis">' + App.fmt.big(v) + '</text>';
      }
      const every = Math.ceil(points.length / Math.max(2, Math.floor((W - m.l - m.r) / 56)));
      points.forEach((p, i) => {
        if (i % every === 0 || i === points.length - 1)
          g += '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle" class="axis">' + App.esc(p.x) + '</text>';
      });
      const path = points.map((p, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join(' ');
      const area = path + ' L' + X(points.length - 1) + ' ' + Y(lo) + ' L' + X(0) + ' ' + Y(lo) + ' Z';
      const dots = points.map((p, i) => '<circle cx="' + X(i) + '" cy="' + Y(p.y) + '" r="' + (p.hi ? 5.5 : 3.5) + '" class="' + (p.hi ? 'dot-pr' : 'dot') + '"/>').join('');
      const last = points[points.length - 1];
      const lx = X(points.length - 1), ly = Y(last.y);
      const label = '<text x="' + Math.min(lx, W - m.r - 4) + '" y="' + (ly - 12) + '" text-anchor="' + (points.length > 1 ? 'end' : 'middle') + '" class="val">' + App.fmt.n(last.y) + (opts.unit ? ' ' + opts.unit : '') + '</text>';
      el.innerHTML = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' +
        '<defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".35"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>' +
        g + '<path d="' + area + '" fill="url(#ga)"/><path d="' + path + '" class="ln"/>' + dots + label + '</svg>';
    },

    /** bars: [{x, y, cur?}] */
    bars(el, bars, opts) {
      opts = opts || {};
      const W = el.clientWidth || 320, H = el.clientHeight || 160;
      const m = { l: 6, r: 6, t: 20, b: 24 };
      const max = Math.max(1, ...bars.map(b => b.y));
      const bw = (W - m.l - m.r) / bars.length;
      let s = '';
      bars.forEach((b, i) => {
        const h = ((H - m.t - m.b) * b.y) / max;
        const x = m.l + i * bw + bw * 0.18, w = bw * 0.64;
        s += '<rect x="' + x + '" y="' + (H - m.b - h) + '" width="' + w + '" height="' + Math.max(h, b.y ? 2 : 1) + '" rx="4" class="' + (b.cur ? 'bar cur' : 'bar') + '"/>';
        if (b.y && (bw > 58 || b.cur || b.y === max)) s += '<text x="' + (x + w / 2) + '" y="' + (H - m.b - h - 6) + '" text-anchor="middle" class="val sm">' + (opts.fmt ? opts.fmt(b.y) : b.y) + '</text>';
        if (i % Math.ceil(36 / bw) === 0 || b.cur) s += '<text x="' + (x + w / 2) + '" y="' + (H - 6) + '" text-anchor="middle" class="axis">' + App.esc(b.x) + '</text>';
      });
      el.innerHTML = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + s + '</svg>';
    }
  };

  function nice(x) {
    const p = Math.pow(10, Math.floor(Math.log10(x || 1)));
    const f = x / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  }
})();
