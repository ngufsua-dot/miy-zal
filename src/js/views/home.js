/* Головний екран і панель «Почати тренування». */
(function () {
  const App = (window.App = window.App || {});
  const { esc, fmt, icon, stats } = App;

  App.views.home = {
    title: 'Головна',
    render() {
      const st = App.store.state;
      const last = App.store.sorted()[0];
      const t = stats.totals();
      const streak = stats.weekStreak();
      const open = App.store.sorted().find(w => !w.finished && w.date === App.today());
      const prs = recentPRs();
      const greet = hello();

      return '<header class="top"><div><p class="muted">' + esc(fmt.dateDay(App.today())) + '</p><h1>' + greet + '</h1></div>' +
        '<button type="button" class="icon-btn" data-go="settings" aria-label="Налаштування">' + icon('more') + '</button></header>' +

        '<section class="hero">' +
          (open
            ? '<button type="button" class="btn primary xl" data-open="' + esc(open.id) + '">' + icon('play') + '<span>Продовжити: ' + esc(open.name) + '</span></button>'
            : '<button type="button" class="btn primary xl" data-act="start">' + icon('plus') + '<span>Почати тренування</span></button>') +
          '<div class="row gap">' +
            '<button type="button" class="btn tile grow" data-go="history">' + icon('history') + '<span>Історія тренувань</span></button>' +
            '<button type="button" class="btn tile grow" data-go="progress">' + icon('chart') + '<span>Мій прогрес</span></button>' +
          '</div>' +
        '</section>' +

        '<section class="stat-grid">' +
          tile(t.workouts, 'тренувань усього') +
          tile(t.thisWeek, 'цього тижня') +
          tile(fmt.big(t.volume), 'кг піднято загалом') +
          tile(streak, fmt.plural(streak, 'тиждень', 'тижні', 'тижнів') + ' поспіль', streak > 1) +
        '</section>' +

        '<h2 class="sec">Останнє тренування</h2>' +
        (last ? App.workoutCard(last, true) : empty()) +

        (prs.length ? '<h2 class="sec">Нові рекорди</h2><div class="list">' + prs.map(p =>
          '<button type="button" class="pr-row" data-ex="' + esc(p.name) + '">' + icon('trophy', 'gold') +
          '<span class="grow"><b>' + esc(p.name) + '</b><small class="muted">' + fmt.relative(p.date) + '</small></span>' +
          '<span class="pr-val">' + fmt.kg(p.weight) + ' × ' + p.reps + '</span></button>').join('') + '</div>' : '');

      function tile(v, label, hot) {
        return '<div class="stat' + (hot ? ' hot' : '') + '"><b>' + v + '</b><span>' + label + '</span></div>';
      }
      function empty() {
        return '<div class="empty"><div class="empty-art">' + icon('dumbbell') + '</div><p><b>Тут з\'явиться ваше перше тренування.</b></p>' +
          '<p class="muted">Натисніть «Почати тренування», додайте вправи й записуйте кожен підхід.</p>' +
          (st.workouts.length ? '' : '<button type="button" class="btn ghost" data-act="demo">Подивитися з прикладом даних</button>') + '</div>';
      }
    },
    mount(root) {
      root.querySelector('[data-act="start"]') && (root.querySelector('[data-act="start"]').onclick = App.startSheet);
      const d = root.querySelector('[data-act="demo"]');
      if (d) d.onclick = () => { App.demo(); App.render(); App.toast('Додано приклад. Видалити можна в Налаштуваннях.'); };
    }
  };

  function hello() {
    const h = new Date().getHours();
    return h < 5 ? 'Доброї ночі' : h < 12 ? 'Доброго ранку' : h < 18 ? 'Добрий день' : 'Добрий вечір';
  }

  /** Рекорди, встановлені за останні 14 днів. */
  function recentPRs() {
    const since = fmt.iso(new Date(Date.now() - 14 * 864e5));
    return stats.records().filter(r => r.maxDate >= since && r.sessions > 1)
      .map(r => ({ name: r.name, weight: r.maxWeight, reps: r.repsAtMax, date: r.maxDate }))
      .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  }

  /** Картка тренування (використовується на головній та в історії). */
  App.workoutCard = function (w, big) {
    const vol = stats.workoutVolume(w);
    const sets = stats.workoutSets(w);
    const names = w.exercises.map(e => e.name);
    const d = fmt.parse(w.date);
    const mon = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'][d.getMonth()];
    return '<article class="wcard' + (big ? ' big' : '') + '">' +
      '<button type="button" class="wcard-main" data-open="' + esc(w.id) + '">' +
        '<span class="wdate"><b>' + d.getDate() + '</b><small>' + mon + '</small></span>' +
        '<span class="wbody"><span class="wname">' + esc(w.name) + (w.finished ? '' : ' <i class="tag">триває</i>') + '</span>' +
        '<span class="wex">' + (names.length ? esc(names.slice(0, big ? 5 : 3).join(' · ')) + (names.length > (big ? 5 : 3) ? ' +' + (names.length - (big ? 5 : 3)) : '') : 'Без вправ') + '</span>' +
        '<span class="wmeta"><span>' + w.exercises.length + ' ' + fmt.plural(w.exercises.length, 'вправа', 'вправи', 'вправ') + '</span>' +
        '<span>' + sets + ' ' + fmt.plural(sets, 'підхід', 'підходи', 'підходів') + '</span>' +
        '<span>' + fmt.big(vol) + ' кг</span></span></span>' +
      '</button>' +
      '<button type="button" class="icon-btn" data-menu="' + esc(w.id) + '" aria-label="Дії">' + icon('more') + '</button>' +
      '</article>';
  };

  /** Панель створення нового тренування. */
  App.startSheet = function () {
    const recent = [];
    App.store.sorted().forEach(w => { if (recent.length < 5 && !recent.some(r => r.name === w.name) && w.exercises.length) recent.push(w); });
    App.sheet.open(
      '<h3 class="sheet-title">Нове тренування</h3>' +
      '<label class="field"><span>Назва</span><input id="nw-name" type="text" placeholder="Напр.: Груди + Трицепс" autocomplete="off"></label>' +
      '<div class="chips">' + App.templates.map(t => '<button type="button" class="chip" data-tpl="' + esc(t) + '">' + esc(t) + '</button>').join('') + '</div>' +
      '<label class="field"><span>Дата</span><input id="nw-date" type="date" value="' + App.today() + '"></label>' +
      '<button type="button" class="btn primary xl" id="nw-go">' + icon('play') + '<span>Почати</span></button>' +
      (recent.length ? '<h4 class="sec sm">Або повторити попереднє</h4><div class="list">' + recent.map(w =>
        '<button type="button" class="pick-row" data-copy="' + esc(w.id) + '">' + icon('copy') + '<span class="grow"><b>' + esc(w.name) + '</b><small class="muted">' +
        fmt.date(w.date) + ' · ' + w.exercises.length + ' ' + fmt.plural(w.exercises.length, 'вправа', 'вправи', 'вправ') + '</small></span></button>').join('') + '</div>' : ''),
      p => {
        const name = App.$('#nw-name', p);
        App.$$('[data-tpl]', p).forEach(b => (b.onclick = () => {
          name.value = b.dataset.tpl;
          App.$$('[data-tpl]', p).forEach(x => x.classList.toggle('on', x === b));
        }));
        App.$('#nw-go', p).onclick = () => {
          const w = App.store.create({ name: name.value.trim() || 'Тренування', date: App.$('#nw-date', p).value || App.today(), exercises: [] });
          App.sheet.close();
          App.go('workout', { id: w.id, fresh: true });
        };
        App.$$('[data-copy]', p).forEach(b => (b.onclick = () => {
          const w = App.store.duplicate(b.dataset.copy);
          const date = App.$('#nw-date', p).value;
          if (date) { w.date = date; App.store.save(w.id); }
          App.sheet.close();
          App.go('workout', { id: w.id });
          App.toast('Скопійовано. Значення взято з минулого разу.');
        }));
      }
    );
  };

  /** Меню дій для тренування. */
  App.workoutMenu = function (id) {
    const w = App.store.get(id);
    if (!w) return;
    App.sheet.open(
      '<h3 class="sheet-title">' + esc(w.name) + '</h3><p class="muted">' + fmt.dateDay(w.date) + '</p>' +
      '<div class="list">' +
      '<button type="button" class="pick-row" data-a="open">' + icon('edit') + '<span class="grow">Відкрити й редагувати</span></button>' +
      '<button type="button" class="pick-row" data-a="copy">' + icon('copy') + '<span class="grow">Скопіювати на сьогодні</span></button>' +
      '<button type="button" class="pick-row" data-a="cmp">' + icon('chart') + '<span class="grow">Порівняти з попереднім</span></button>' +
      '<button type="button" class="pick-row danger-text" data-a="del">' + icon('trash') + '<span class="grow">Видалити тренування</span></button>' +
      '</div>',
      p => {
        App.$('[data-a=open]', p).onclick = () => { App.sheet.close(); App.go('workout', { id }); };
        App.$('[data-a=copy]', p).onclick = () => {
          const c = App.store.duplicate(id); App.sheet.close(); App.go('workout', { id: c.id }); App.toast('Створено копію на сьогодні');
        };
        App.$('[data-a=cmp]', p).onclick = () => { App.sheet.close(); setTimeout(() => App.compareSheet(id), 230); };
        App.$('[data-a=del]', p).onclick = () => { App.sheet.close(); setTimeout(() => App.deleteWorkout(id), 230); };
      }
    );
  };

  App.deleteWorkout = function (id, after) {
    const w = App.store.get(id);
    if (!w) return;
    App.confirm('Видалити тренування?', '«' + w.name + '» від ' + fmt.date(w.date, true) + ' буде видалено.', 'Видалити', () => {
      const copy = JSON.parse(JSON.stringify(w));
      App.store.remove(id);
      after ? after() : App.render();
      App.toast('Тренування видалено', { label: 'Повернути', run: () => { App.store.state.workouts.push(copy); App.store.save(); App.render(); } });
    }, true);
  };
})();
