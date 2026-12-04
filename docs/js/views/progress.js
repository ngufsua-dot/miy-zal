/* Мій прогрес: загальна статистика, графік по тижнях, особисті рекорди, порівняння останнього тренування,
   а також екран історії окремої вправи з графіком. */
(function () {
  const App = (window.App = window.App || {});
  const { esc, fmt, icon, stats } = App;
  let weekMetric = 'volume', exMetric = 'max', prQuery = '';

  App.views.progress = {
    title: 'Прогрес',
    render() {
      const t = stats.totals();
      const recs = stats.records();
      const last = App.store.sorted().find(w => w.exercises.length);
      const q = prQuery.trim().toLowerCase();
      const shown = recs.filter(r => !q || r.name.toLowerCase().includes(q));
      return '<header class="top"><div><h1>Мій прогрес</h1><p class="muted">Усе, що ви підняли, в одному місці</p></div></header>' +
        '<section class="stat-grid">' +
          '<div class="stat"><b>' + t.workouts + '</b><span>тренувань</span></div>' +
          '<div class="stat"><b>' + t.exercises + '</b><span>виконаних вправ</span></div>' +
          '<div class="stat hot"><b>' + fmt.big(t.volume) + '</b><span>кг загальний обсяг</span></div>' +
          '<div class="stat"><b>' + t.sets + '</b><span>підходів · ' + fmt.big(t.reps) + ' повт.</span></div>' +
        '</section>' +

        '<section class="panel"><div class="row between"><h2 class="sec flat">Останні 12 тижнів</h2>' +
          '<div class="seg"><button type="button" data-wm="volume" class="' + (weekMetric === 'volume' ? 'on' : '') + '">Обсяг</button>' +
          '<button type="button" data-wm="count" class="' + (weekMetric === 'count' ? 'on' : '') + '">Тренування</button></div></div>' +
          '<div class="chart bars" id="week-chart"></div></section>' +

        (last ? '<section class="panel"><h2 class="sec flat">Останнє тренування: ' + esc(last.name) + '</h2><p class="muted small">' + fmt.dateDay(last.date) + '</p>' + App.compareHTML(last) + '</section>' : '') +

        '<h2 class="sec">' + icon('trophy', 'gold') + ' Особисті рекорди</h2>' +
        (recs.length > 6 ? '<label class="search">' + icon('search') + '<input id="pr-q" type="search" placeholder="Знайти вправу" value="' + esc(prQuery) + '"></label>' : '') +
        (recs.length ? '<div class="list pr-list">' + shown.map(r =>
          '<button type="button" class="pr-card" data-ex="' + esc(r.name) + '">' +
            '<span class="grow"><b>' + esc(r.name) + '</b><small class="muted">' + r.sessions + ' ' + fmt.plural(r.sessions, 'тренування', 'тренування', 'тренувань') + ' · рекорд ' + fmt.date(r.maxDate) + '</small></span>' +
            (r.maxWeight ? '<span class="pr-nums"><b>' + fmt.n(r.maxWeight) + '<small> кг × ' + r.repsAtMax + '</small></b><small class="muted">1ПМ ≈ ' + fmt.n(Math.round(r.best1rm)) + ' кг</small></span>'
              : '<span class="pr-nums"><b>' + r.maxReps + '<small> повт.</small></b><small class="muted">власна вага</small></span>') +
          '</button>').join('') + '</div>'
          : '<div class="empty slim"><p class="muted">Рекорди з\'являться після першого записаного підходу.</p></div>');
    },
    mount(root) {
      const el = App.$('#week-chart', root);
      const draw = () => App.chart.bars(el, weeks(), weekMetric === 'volume' ? { fmt: fmt.big } : {});
      draw();
      App.onResize(draw);
      App.$$('[data-wm]', root).forEach(b => (b.onclick = () => { weekMetric = b.dataset.wm; App.render(); }));
      const q = App.$('#pr-q', root);
      if (q) q.oninput = () => { prQuery = q.value; const pos = q.selectionStart; App.render(); const n = App.$('#pr-q'); n.focus(); n.setSelectionRange(pos, pos); };
    }
  };

  function weeks() {
    const out = [];
    const now = new Date();
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
    for (let i = 11; i >= 0; i--) {
      const s = new Date(monday); s.setDate(s.getDate() - i * 7);
      const e = new Date(s); e.setDate(e.getDate() + 7);
      const a = fmt.iso(s), b = fmt.iso(e);
      const ws = App.store.state.workouts.filter(w => w.date >= a && w.date < b);
      out.push({ x: fmt.short(a), y: weekMetric === 'volume' ? Math.round(ws.reduce((t, w) => t + stats.workoutVolume(w), 0)) : ws.length, cur: i === 0 });
    }
    return out;
  }

  /* ---------- Історія окремої вправи ---------- */
  App.views.exercise = {
    title: 'Вправа',
    nav: 'progress',
    render(params) {
      const name = params.name;
      const h = stats.history(name);
      const rec = stats.records().find(r => r.name === name);
      const maxVol = h.reduce((m, x) => Math.max(m, x.volume), 0);
      const custom = App.store.state.customExercises.some(e => e.name === name);
      const rows = h.slice().reverse().map((x, i, arr) => {
        const prev = arr[i + 1];
        return '<article class="hist-row"><div class="row between"><button type="button" class="link strong" data-open="' + esc(x.workout.id) + '">' + fmt.dateDay(x.date) + '</button>' +
          '<span class="muted small">' + esc(x.workout.name) + '</span></div>' +
          '<div class="set-pills">' + x.sets.map(s => '<span class="pill' + (rec && s.weight === rec.maxWeight ? ' gold' : '') + '">' + s.reps + ' × ' + fmt.n(s.weight) + '</span>').join('') + '</div>' +
          '<div class="hist-meta"><span>Макс <b>' + fmt.kg(x.maxWeight) + '</b>' + (prev ? ' ' + fmt.delta(x.maxWeight, prev.maxWeight) : '') + '</span>' +
          '<span>Обсяг <b>' + fmt.big(x.volume) + '</b>' + (prev ? ' ' + fmt.delta(x.volume, prev.volume) : '') + '</span>' +
          '<span>Повт. <b>' + x.reps + '</b></span></div>' +
          (x.ex.comment ? '<p class="muted small">' + icon('note') + ' ' + esc(x.ex.comment) + '</p>' : '') + '</article>';
      }).join('');

      return '<header class="top"><button type="button" class="icon-btn" data-back aria-label="Назад">' + icon('back') + '</button>' +
        '<div class="grow"><h1 class="h-ex">' + esc(name) + '</h1><p class="muted">' + esc(App.groupOf(name) || 'Вправа') + '</p></div></header>' +
        (rec ? '<section class="stat-grid">' +
          (rec.maxWeight ? '<div class="stat hot"><b>' + fmt.n(rec.maxWeight) + '<small> кг</small></b><span>макс. вага × ' + rec.repsAtMax + '</span></div>'
            : '<div class="stat hot"><b>' + rec.maxReps + '</b><span>макс. повторень за підхід</span></div>') +
          '<div class="stat"><b>' + fmt.n(Math.round(rec.best1rm)) + '<small> кг</small></b><span>розрахунковий 1ПМ</span></div>' +
          '<div class="stat"><b>' + fmt.big(maxVol) + '</b><span>макс. обсяг за раз</span></div>' +
          '<div class="stat"><b>' + rec.sessions + '</b><span>' + fmt.plural(rec.sessions, 'тренування', 'тренування', 'тренувань') + '</span></div>' +
        '</section>' +
        '<section class="panel"><div class="row between"><h2 class="sec flat">Графік прогресу</h2><div class="seg">' +
          [['max', 'Вага'], ['1rm', '1ПМ'], ['vol', 'Обсяг']].map(m => '<button type="button" data-em="' + m[0] + '" class="' + (exMetric === m[0] ? 'on' : '') + '">' + m[1] + '</button>').join('') +
        '</div></div><div class="chart" id="ex-chart"></div>' +
        '<p class="muted small">Великі точки — нові рекорди. 1ПМ розраховано за формулою Еплі.</p></section>' +
        '<h2 class="sec">Усі виконання</h2><div class="list">' + rows + '</div>'
        : '<div class="empty"><p><b>Ще немає записів цієї вправи.</b></p><p class="muted">Додайте її в тренування — і тут з\'явиться графік.</p></div>') +
        (custom ? '<button type="button" class="btn ghost danger-text wide" id="del-custom">' + icon('trash') + '<span>Прибрати зі списку власних вправ</span></button>' : '');
    },
    mount(root, params) {
      const el = App.$('#ex-chart', root);
      if (el) {
        const h = stats.history(params.name);
        let best = 0;
        const pts = h.map(x => {
          const bw = !h.some(z => z.maxWeight > 0);
          const y = bw ? (exMetric === 'vol' ? x.reps : Math.max(...x.sets.map(s => s.reps))) : exMetric === 'max' ? x.maxWeight : exMetric === '1rm' ? Math.round(x.best1rm * 10) / 10 : x.volume;
          const hi = y > best && best > 0; if (y > best) best = y;
          return { x: fmt.short(x.date), y, hi };
        });
        const bwEx = !h.some(z => z.maxWeight > 0);
        const draw = () => App.chart.line(el, pts, { unit: bwEx ? 'повт.' : 'кг' });
        draw();
        App.onResize(draw);
        App.$$('[data-em]', root).forEach(b => (b.onclick = () => { exMetric = b.dataset.em; App.render(); }));
      }
      const dc = App.$('#del-custom', root);
      if (dc) dc.onclick = () => { App.store.removeCustomExercise(params.name); App.toast('Прибрано зі списку (історія лишилась)'); App.render(); };
    }
  };
})();
