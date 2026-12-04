/* Редактор тренування: вправи, підходи, вага/повтори для кожного підходу, позначка «виконано»,
   порядок вправ, коментарі, автозаповнення з минулого разу, рекорди, завершення з підсумком. */
(function () {
  const App = (window.App = window.App || {});
  const { esc, fmt, icon, stats } = App;

  App.views.workout = {
    title: 'Тренування',
    nav: 'history',
    render(params) {
      const w = App.store.get(params.id);
      if (!w) return '<header class="top"><button type="button" class="icon-btn" data-back>' + icon('back') + '</button><h1>Не знайдено</h1></header>';
      const done = stats.doneSets(w), all = stats.totalSets(w);
      return '<header class="top sticky"><button type="button" class="icon-btn" data-back aria-label="Назад">' + icon('back') + '</button>' +
        '<div class="grow top-mid"><input class="title-in" id="w-name" value="' + esc(w.name) + '" aria-label="Назва тренування" autocomplete="off">' +
        '<input class="date-in" id="w-date" type="date" value="' + w.date + '" aria-label="Дата"></div>' +
        '<button type="button" class="icon-btn" data-menu="' + esc(w.id) + '" aria-label="Дії">' + icon('more') + '</button></header>' +

        '<div class="w-summary" id="w-summary">' + summary(w) + '</div>' +
        '<div class="progress-line"><i style="width:' + (all ? (100 * done) / all : 0) + '%"></i></div>' +

        '<div id="ex-list">' + (w.exercises.length ? w.exercises.map((e, i) => exCard(w, e, i)).join('') :
          '<div class="empty slim"><p><b>Додайте першу вправу.</b></p><p class="muted">Вага й повтори підставляться з минулого разу автоматично.</p></div>') + '</div>' +

        '<button type="button" class="btn primary xl" id="add-ex">' + icon('plus') + '<span>Додати вправу</span></button>' +
        '<label class="field note"><span>Нотатка до тренування</span><textarea id="w-note" rows="2" placeholder="Самопочуття, сон, що змінити наступного разу…">' + esc(w.note) + '</textarea></label>' +
        '<div class="row gap foot-actions">' +
          '<button type="button" class="btn ghost grow" id="rest-btn">' + icon('timer') + '<span>Таймер</span></button>' +
          '<button type="button" class="btn ' + (w.finished ? 'ghost' : 'accent') + ' grow" id="finish">' + icon('check') + '<span>' + (w.finished ? 'Підсумок' : 'Завершити') + '</span></button>' +
        '</div>';
    },

    mount(root, params) {
      const w = App.store.get(params.id);
      if (!w) return;
      const save = () => App.store.save(w.id);

      App.$('#w-name', root).oninput = e => { w.name = e.target.value; save(); };
      App.$('#w-name', root).onblur = e => { if (!e.target.value.trim()) { w.name = 'Тренування'; e.target.value = w.name; save(); } };
      App.$('#w-date', root).onchange = e => { if (e.target.value) { w.date = e.target.value; save(); App.render(); } };
      App.$('#w-note', root).oninput = e => { w.note = e.target.value; save(); };
      App.$('#add-ex', root).onclick = () => App.pickExercise(name => addExercise(w, name));
      App.$('#rest-btn', root).onclick = App.timer.picker;
      App.$('#finish', root).onclick = () => {
        if (!w.finished) { w.finished = true; save(); }
        App.summarySheet(w.id);
      };
      if (params.fresh) { params.fresh = false; setTimeout(() => App.pickExercise(name => addExercise(w, name)), 250); }

      const list = App.$('#ex-list', root);

      // Введення ваги/повторів — без перерисовки, щоб не губився фокус.
      list.addEventListener('input', e => {
        const t = e.target;
        const card = t.closest('[data-ei]');
        if (!card) return;
        const ex = w.exercises[+card.dataset.ei];
        if (t.matches('.in-w, .in-r')) {
          const row = t.closest('[data-si]');
          const s = ex.sets[+row.dataset.si];
          if (t.classList.contains('in-w')) s.weight = App.num(t.value); else s.reps = Math.round(App.num(t.value));
          updateRow(w, ex, row);
          updateSummary(w);
          save();
        } else if (t.matches('.ex-comment')) {
          ex.comment = t.value; save();
        }
      });
      list.addEventListener('focusin', e => { if (e.target.matches('.in-w, .in-r')) setTimeout(() => e.target.select(), 0); });

      list.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        const card = b.closest('[data-ei]');
        const ei = +card.dataset.ei;
        const ex = w.exercises[ei];
        const a = b.dataset.a;
        if (a === 'tick') {
          const row = b.closest('[data-si]');
          const s = ex.sets[+row.dataset.si];
          // Порожні поля — взяти підказку (минулого разу)
          if (!s.done) {
            const wi = App.$('.in-w', row), ri = App.$('.in-r', row);
            if (!wi.value && wi.placeholder !== '—') { s.weight = App.num(wi.placeholder); wi.value = fmt.n(s.weight).replace(/\s/g, ''); }
            if (!ri.value && ri.placeholder !== '—') { s.reps = App.num(ri.placeholder); ri.value = s.reps; }
          }
          s.done = !s.done;
          App.haptic(15);
          row.classList.toggle('done', s.done);
          b.setAttribute('aria-pressed', s.done);
          updateRow(w, ex, row);
          updateSummary(w);
          save();
          if (s.done && App.store.state.settings.autoRest !== false) App.timer.start(App.store.state.settings.rest || 90);
        } else if (a === 'add-set') {
          const prev = ex.sets[ex.sets.length - 1];
          const last = stats.last(ex.name, w);
          const hint = last && last.ex.sets[ex.sets.length];
          ex.sets.push({ reps: prev ? prev.reps : hint ? hint.reps : 0, weight: prev ? prev.weight : hint ? hint.weight : 0, done: false });
          save(); App.render();
          const rows = App.$$('[data-ei="' + ei + '"] [data-si]');
          rows.length && App.$('.in-w', rows[rows.length - 1]).focus({ preventScroll: true });
        } else if (a === 'del-set') {
          const si = +b.closest('[data-si]').dataset.si;
          ex.sets.splice(si, 1); save(); App.render();
        } else if (a === 'up' || a === 'down') {
          const to = a === 'up' ? ei - 1 : ei + 1;
          if (to < 0 || to >= w.exercises.length) return;
          [w.exercises[ei], w.exercises[to]] = [w.exercises[to], w.exercises[ei]];
          save(); App.render();
          const moved = App.$('[data-ei="' + to + '"]');
          moved && moved.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } else if (a === 'del-ex') {
          App.confirm('Видалити вправу?', '«' + ex.name + '» і всі її підходи буде прибрано з цього тренування.', 'Видалити', () => {
            const removed = w.exercises.splice(ei, 1)[0];
            save(); App.render();
            App.toast('Вправу видалено', { label: 'Повернути', run: () => { w.exercises.splice(ei, 0, removed); save(); App.render(); } });
          }, true);
        } else if (a === 'note') {
          const c = App.$('.ex-comment', card);
          c.hidden = !c.hidden;
          if (!c.hidden) c.focus();
        } else if (a === 'hist') {
          App.go('exercise', { name: ex.name });
        } else if (a === 'fill') {
          const last = stats.last(ex.name, w);
          if (!last) return;
          ex.sets = last.ex.sets.filter(s => s.reps > 0).map(s => ({ reps: s.reps, weight: s.weight, done: false }));
          save(); App.render(); App.toast('Підставлено значення з ' + fmt.date(last.date));
        }
      });
    }
  };

  function summary(w) {
    const done = stats.doneSets(w), all = stats.totalSets(w);
    return '<span><b>' + w.exercises.length + '</b> ' + fmt.plural(w.exercises.length, 'вправа', 'вправи', 'вправ') + '</span>' +
      '<span><b>' + done + '/' + all + '</b> підходів</span>' +
      '<span><b>' + fmt.big(stats.workoutVolume(w)) + '</b> кг обсяг</span>';
  }
  function updateSummary(w) {
    App.$('#w-summary').innerHTML = summary(w);
    const all = stats.totalSets(w);
    App.$('.progress-line i').style.width = (all ? (100 * stats.doneSets(w)) / all : 0) + '%';
  }

  function exCard(w, e, i) {
    const last = stats.last(e.name, w);
    const best = stats.bestBefore(e.name, w.id);
    const group = App.groupOf(e.name);
    const n = w.exercises.length;
    return '<section class="ex-card" data-ei="' + i + '">' +
      '<div class="ex-head">' +
        '<button type="button" class="ex-title" data-a="hist"><b>' + esc(e.name) + '</b>' +
          '<small class="muted">' + (group ? esc(group) + ' · ' : '') + (best.weight ? 'рекорд ' + fmt.kg(best.weight) : 'перший раз') + '</small></button>' +
        '<div class="ex-tools">' +
          '<button type="button" class="icon-btn sm" data-a="up" aria-label="Вище"' + (i === 0 ? ' disabled' : '') + '>' + icon('up') + '</button>' +
          '<button type="button" class="icon-btn sm" data-a="down" aria-label="Нижче"' + (i === n - 1 ? ' disabled' : '') + '>' + icon('down') + '</button>' +
          '<button type="button" class="icon-btn sm" data-a="del-ex" aria-label="Видалити вправу">' + icon('trash') + '</button>' +
        '</div></div>' +
      (last ? '<div class="last-time"><span>' + icon('history') + ' Минулого разу, ' + fmt.relative(last.date) + ': <b>' + esc(fmt.sets(last.sets)) + '</b></span>' +
        '<button type="button" class="link" data-a="fill">Підставити</button></div>' : '') +
      '<div class="sets">' +
        '<div class="set-h"><span>#</span><span>Минулого разу</span><span>Вага, кг</span><span>Повтори</span><span></span><span></span></div>' +
        e.sets.map((s, j) => setRow(e, s, j, last, best)).join('') +
      '</div>' +
      '<div class="ex-foot">' +
        '<button type="button" class="btn ghost sm" data-a="add-set">' + icon('plus') + '<span>Підхід</span></button>' +
        '<button type="button" class="btn ghost sm' + (e.comment ? ' on' : '') + '" data-a="note">' + icon('note') + '<span>Коментар</span></button>' +
      '</div>' +
      '<textarea class="ex-comment" rows="2" placeholder="Коментар до вправи: техніка, хват, відчуття…"' + (e.comment ? '' : ' hidden') + '>' + esc(e.comment) + '</textarea>' +
    '</section>';
  }

  function setRow(e, s, j, last, best) {
    const p = last && last.ex.sets[j];
    const isPR = s.reps > 0 && best.weight > 0 && s.weight > best.weight;
    return '<div class="set' + (s.done ? ' done' : '') + '" data-si="' + j + '">' +
      '<span class="set-n">' + (j + 1) + '</span>' +
      '<span class="prev">' + (p && p.reps ? p.reps + '×' + fmt.n(p.weight) : '—') + '</span>' +
      '<input class="in-w" type="text" inputmode="decimal" enterkeyhint="next" value="' + (s.weight || s.reps ? fmt.n(s.weight).replace(/\s/g, '') : '') + '" placeholder="' + (p ? fmt.n(p.weight).replace(/\s/g, '') : '—') + '" aria-label="Вага, підхід ' + (j + 1) + '">' +
      '<input class="in-r" type="text" inputmode="numeric" enterkeyhint="done" value="' + (s.reps || '') + '" placeholder="' + (p ? p.reps : '—') + '" aria-label="Повтори, підхід ' + (j + 1) + '">' +
      '<button type="button" class="tick" data-a="tick" aria-pressed="' + s.done + '" aria-label="Підхід виконано">' + icon('check') + '</button>' +
      '<button type="button" class="del" data-a="del-set" aria-label="Видалити підхід">' + icon('x') + '</button>' +
      '<span class="pr-badge"' + (isPR ? '' : ' hidden') + '>PR</span>' +
    '</div>';
  }

  function updateRow(w, ex, row) {
    const best = stats.bestBefore(ex.name, w.id);
    const s = ex.sets[+row.dataset.si];
    const isPR = s.reps > 0 && best.weight > 0 && s.weight > best.weight;
    const b = App.$('.pr-badge', row);
    if (isPR && b.hidden) App.haptic(30);
    b.hidden = !isPR;
  }

  function addExercise(w, name) {
    const last = stats.last(name, w);
    const sets = last ? last.ex.sets.filter(s => s.reps > 0).map(s => ({ reps: s.reps, weight: s.weight, done: false }))
      : [0, 1, 2].map(() => ({ reps: 0, weight: 0, done: false }));
    w.exercises.push({ id: App.uid(), name, comment: '', sets });
    App.store.save(w.id);
    App.render();
  }

  /** Вибір вправи: пошук, групи, нещодавні, власні. */
  App.pickExercise = function (onPick) {
    const st = App.store.state;
    const recent = [];
    App.store.sorted().forEach(w => w.exercises.forEach(e => { if (recent.length < 8 && !recent.includes(e.name)) recent.push(e.name); }));
    const groups = Object.keys(App.catalog).concat(st.customExercises.length ? ['Власні'] : []);
    let group = recent.length ? 'Нещодавні' : groups[0];
    let added = 0;

    App.sheet.open(
      '<div class="row between"><h3 class="sheet-title">Додати вправу</h3><button type="button" class="btn ghost sm" data-close>Готово</button></div>' +
      '<label class="search">' + icon('search') + '<input id="ex-q" type="search" placeholder="Пошук або назва нової вправи" autocomplete="off"></label>' +
      '<div class="chips scroll-x" id="ex-groups"></div>' +
      '<div class="list pick-list" id="ex-res"></div>',
      p => {
        const q = App.$('#ex-q', p), res = App.$('#ex-res', p), gr = App.$('#ex-groups', p);
        const draw = () => {
          const all = ['Нещодавні'].filter(() => recent.length).concat(groups);
          gr.innerHTML = all.map(g => '<button type="button" class="chip' + (g === group && !q.value ? ' on' : '') + '" data-g="' + esc(g) + '">' + esc(g) + '</button>').join('');
          const term = q.value.trim().toLowerCase();
          let items;
          if (term) {
            const pool = new Set([].concat(...Object.values(App.catalog), st.customExercises.map(e => e.name), recent));
            items = [...pool].filter(n => n.toLowerCase().includes(term));
          } else if (group === 'Нещодавні') items = recent;
          else if (group === 'Власні') items = st.customExercises.map(e => e.name);
          else items = App.catalog[group].concat(st.customExercises.filter(e => e.group === group).map(e => e.name));
          const exact = items.some(n => n.toLowerCase() === term);
          res.innerHTML = items.map(n => {
            const l = stats.last(n);
            return '<button type="button" class="pick-row" data-n="' + esc(n) + '"><span class="grow"><b>' + esc(n) + '</b>' +
              (l ? '<small class="muted">' + fmt.relative(l.date) + ': ' + esc(fmt.sets(l.sets.slice(0, 4))) + '</small>' : '') + '</span>' + icon('plus', 'acc') + '</button>';
          }).join('') +
            (term && !exact ? '<div class="custom-add"><p>Немає «' + esc(q.value.trim()) + '» у списку.</p>' +
              '<select id="cg">' + Object.keys(App.catalog).concat('Власні').map(g => '<option' + (g === 'Власні' ? ' selected' : '') + '>' + esc(g) + '</option>').join('') + '</select>' +
              '<button type="button" class="btn primary" id="cadd">' + icon('plus') + '<span>Створити власну вправу</span></button></div>' : '') +
            (!items.length && !term ? '<p class="muted pad">Порожньо. Введіть назву, щоб створити власну вправу.</p>' : '');
          const cadd = App.$('#cadd', p);
          if (cadd) cadd.onclick = () => {
            const name = q.value.trim();
            App.store.addCustomExercise(name, App.$('#cg', p).value);
            pick(name);
            q.value = '';
            draw();
          };
        };
        const pick = name => {
          onPick(name);
          added++;
          App.haptic(10);
          App.toast('Додано: ' + name + (added > 1 ? ' (' + added + ')' : ''));
        };
        gr.onclick = e => { const b = e.target.closest('[data-g]'); if (b) { group = b.dataset.g; q.value = ''; draw(); } };
        res.onclick = e => { const b = e.target.closest('[data-n]'); if (b) { pick(b.dataset.n); b.classList.add('picked'); } };
        q.oninput = draw;
        q.onkeydown = e => { if (e.key === 'Enter') { const c = App.$('#cadd', p) || App.$('[data-n]', res); c && c.click(); } };
        draw();
      }
    );
  };

  /** Підсумок тренування: обсяг, рекорди, порівняння з попереднім таким самим тренуванням. */
  App.summarySheet = function (id) {
    const w = App.store.get(id);
    const prs = [];
    w.exercises.forEach(e => {
      const best = stats.bestBefore(e.name, w.id);
      const top = e.sets.filter(s => s.reps > 0).reduce((m, s) => (s.weight > m.weight ? s : m), { weight: 0, reps: 0 });
      if (best.weight && top.weight > best.weight) prs.push({ name: e.name, w: top.weight, r: top.reps, was: best.weight });
    });
    App.sheet.open(
      '<h3 class="sheet-title">' + icon('fire', 'acc2') + ' Тренування завершено</h3>' +
      '<div class="stat-grid three">' +
        '<div class="stat"><b>' + stats.workoutSets(w) + '</b><span>підходів</span></div>' +
        '<div class="stat"><b>' + w.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.reps, 0), 0) + '</b><span>повторень</span></div>' +
        '<div class="stat hot"><b>' + fmt.big(stats.workoutVolume(w)) + '</b><span>кг обсяг</span></div>' +
      '</div>' +
      (prs.length ? '<h4 class="sec sm">Нові рекорди</h4><div class="list">' + prs.map(p =>
        '<div class="pr-row">' + icon('trophy', 'gold') + '<span class="grow"><b>' + esc(p.name) + '</b><small class="muted">було ' + fmt.kg(p.was) + '</small></span><span class="pr-val">' + fmt.kg(p.w) + ' × ' + p.r + '</span></div>').join('') + '</div>' : '') +
      compareHTML(w) +
      '<div class="row gap"><button type="button" class="btn ghost grow" data-close>Залишитися</button><button type="button" class="btn primary grow" id="sum-home">На головну</button></div>',
      p => { App.$('#sum-home', p).onclick = () => { App.sheet.close(); App.go('home', {}, true); }; }
    );
  };

  App.compareSheet = function (id) {
    const w = App.store.get(id);
    App.sheet.open('<h3 class="sheet-title">' + esc(w.name) + '</h3><p class="muted">' + fmt.dateDay(w.date) + '</p>' + compareHTML(w) +
      '<button type="button" class="btn ghost wide" data-close>Закрити</button>');
  };

  /** Таблиця порівняння з попереднім тренуванням з такою ж назвою (або останнім виконанням кожної вправи). */
  function compareHTML(w) {
    const prev = stats.previousSameName(w);
    const rows = w.exercises.map(e => {
      const cur = sum(e);
      let p = prev && prev.exercises.find(x => x.name === e.name);
      let pv = p ? sum(p) : null;
      if (!pv) { const l = stats.last(e.name, w); if (l && l.workout.id !== w.id) pv = sum(l.ex); }
      return '<tr><td>' + esc(e.name) + '</td><td>' + fmt.n(cur.max) + delta(cur.max, pv && pv.max) + '</td><td>' + cur.reps + delta(cur.reps, pv && pv.reps) + '</td><td>' + fmt.big(cur.vol) + delta(cur.vol, pv && pv.vol, true) + '</td></tr>';
    }).join('');
    if (!rows) return '';
    return '<h4 class="sec sm">Порівняння ' + (prev ? 'з ' + fmt.date(prev.date) : 'з минулим разом') + '</h4>' +
      '<div class="scroll"><table class="cmp"><thead><tr><th>Вправа</th><th>Макс, кг</th><th>Повт.</th><th>Обсяг</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      (prev ? '<p class="muted small">Загальний обсяг: ' + fmt.big(stats.workoutVolume(w)) + ' кг ' + fmt.delta(stats.workoutVolume(w), stats.workoutVolume(prev), 'кг') + '</p>' : '');
    function sum(e) {
      const vs = e.sets.filter(s => s.reps > 0);
      return { max: vs.length ? Math.max(...vs.map(s => s.weight)) : 0, reps: vs.reduce((a, s) => a + s.reps, 0), vol: stats.exVolume(e) };
    }
    function delta(a, b, big) {
      if (b == null) return '<small class="d0"> нове</small>';
      const d = a - b;
      if (!d) return '';
      return '<small class="' + (d > 0 ? 'dup' : 'ddown') + '"> ' + (d > 0 ? '+' : '−') + (big ? fmt.big(Math.abs(d)) : fmt.n(Math.abs(d))) + '</small>';
    }
  }
  App.compareHTML = compareHTML;
})();
