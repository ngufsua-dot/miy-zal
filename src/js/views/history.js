/* Історія тренувань: пошук, фільтр за місяцем, групування за місяцями, дії над тренуванням. */
(function () {
  const App = (window.App = window.App || {});
  const { esc, fmt, icon } = App;
  let query = '', month = '';

  App.views.history = {
    title: 'Історія',
    render() {
      const all = App.store.sorted();
      const months = [...new Set(all.map(w => w.date.slice(0, 7)))];
      if (month && !months.includes(month)) month = '';
      const q = query.trim().toLowerCase();
      const list = all.filter(w => (!month || w.date.startsWith(month)) &&
        (!q || w.name.toLowerCase().includes(q) || w.exercises.some(e => e.name.toLowerCase().includes(q))));
      const groups = [];
      list.forEach(w => {
        const k = w.date.slice(0, 7);
        let g = groups[groups.length - 1];
        if (!g || g.k !== k) groups.push((g = { k, items: [] }));
        g.items.push(w);
      });

      return '<header class="top"><div><h1>Історія</h1><p class="muted">' + all.length + ' ' + fmt.plural(all.length, 'тренування', 'тренування', 'тренувань') + '</p></div>' +
        '<button type="button" class="btn primary sm" data-act="start">' + icon('plus') + '<span>Нове</span></button></header>' +
        (all.length ? '<label class="search">' + icon('search') + '<input id="h-q" type="search" placeholder="Пошук за назвою або вправою" value="' + esc(query) + '"></label>' +
          '<div class="chips scroll-x"><button type="button" class="chip' + (!month ? ' on' : '') + '" data-m="">Усі</button>' +
          months.map(m => '<button type="button" class="chip' + (m === month ? ' on' : '') + '" data-m="' + m + '">' + fmt.month(m + '-01') + '</button>').join('') + '</div>' : '') +
        (groups.length ? groups.map(g => '<h2 class="sec">' + fmt.month(g.k + '-01') + '<small class="muted"> · ' + g.items.length + '</small></h2><div class="cards">' + g.items.map(w => App.workoutCard(w)).join('') + '</div>').join('')
          : '<div class="empty"><div class="empty-art">' + icon('history') + '</div><p><b>' + (all.length ? 'Нічого не знайдено' : 'Історія порожня') + '</b></p><p class="muted">' +
            (all.length ? 'Спробуйте іншу назву або місяць.' : 'Усі завершені й поточні тренування з\'являтимуться тут.') + '</p></div>');
    },
    mount(root) {
      const q = App.$('#h-q', root);
      if (q) q.oninput = () => { query = q.value; const pos = q.selectionStart; App.render(); const n = App.$('#h-q'); n.focus(); n.setSelectionRange(pos, pos); };
      App.$$('[data-m]', root).forEach(b => (b.onclick = () => { month = b.dataset.m; App.render(); }));
      App.$('[data-act="start"]', root).onclick = App.startSheet;
    }
  };
})();
