/* Ядро: маршрутизація між екранами, нижня навігація, делегування кліків, приклад даних, запуск. */
(function () {
  const App = (window.App = window.App || {});
  App.VERSION = '1.0.0';
  App.views = App.views || {};
  App.route = { name: 'home', params: {} };
  const stack = [];
  let resizeFn = null;

  App.go = function (name, params, reset) {
    if (reset) stack.length = 0;
    else if (App.route.name !== name || JSON.stringify(App.route.params) !== JSON.stringify(params || {})) stack.push(App.route);
    App.route = { name, params: params || {} };
    App.render();
    window.scrollTo(0, 0);
  };
  App.back = function () {
    App.route = stack.pop() || { name: 'home', params: {} };
    App.render();
  };
  App.onResize = fn => { resizeFn = fn; };

  App.render = function () {
    const view = App.views[App.route.name] || App.views.home;
    const root = App.$('#view');
    resizeFn = null;
    root.innerHTML = view.render(App.route.params);
    view.mount && view.mount(root, App.route.params);
    const tab = view.nav || App.route.name;
    App.$$('.nav [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    document.title = (view.title === 'Головна' ? '' : view.title + ' · ') + 'Мій зал';
  };

  function delegate(e) {
    const t = e.target.closest('[data-go],[data-open],[data-menu],[data-ex],[data-back],[data-tab]');
    if (!t || t.closest('#sheet')) return;
    if (t.dataset.back !== undefined) return App.back();
    if (t.dataset.go) return App.go(t.dataset.go, {}, t.closest('.nav') != null);
    if (t.dataset.open) return App.go('workout', { id: t.dataset.open });
    if (t.dataset.menu) return App.workoutMenu(t.dataset.menu);
    if (t.dataset.ex) return App.go('exercise', { name: t.dataset.ex });
    if (t.dataset.tab) {
      if (t.dataset.tab === 'workout') {
        const open = App.store.sorted().find(w => !w.finished && w.date === App.today());
        return open ? App.go('workout', { id: open.id }) : App.startSheet();
      }
      return App.go(t.dataset.tab, {}, true);
    }
  }

  /** Приклад даних: 6 тижнів спліту з поступовим прогресом. */
  App.demo = function () {
    const plan = [
      ['Груди + Трицепс', [['Жим штанги лежачи', 60, 2.5, [12, 10, 8, 6]], ['Жим гантелей на похилій лаві', 22, 1, [12, 10, 10]], ['Віджимання на брусах', 0, 0, [15, 12, 10]], ['Французький жим', 25, 1.25, [12, 10, 10]], ['Розгинання рук на блоці', 30, 1, [15, 12, 12]]]],
      ['Спина + Біцепс', [['Підтягування', 0, 0, [10, 8, 8, 6]], ['Тяга штанги в нахилі', 50, 2.5, [12, 10, 8]], ['Тяга верхнього блока до грудей', 55, 2.5, [12, 10, 10]], ['Підйом штанги на біцепс', 25, 1.25, [12, 10, 8]], ['Молотки', 12, 1, [12, 12, 10]]]],
      ['Ноги', [['Присідання зі штангою', 70, 5, [10, 8, 8, 6]], ['Жим ногами', 140, 10, [12, 10, 10]], ['Румунська тяга', 60, 2.5, [12, 10, 10]], ['Згинання ніг лежачи', 35, 2.5, [12, 12, 10]], ['Підйом на носки стоячи', 50, 5, [15, 15, 12]]]]
    ];
    const start = new Date(); start.setDate(start.getDate() - 41);
    let k = 0;
    for (let d = 0; d < 42; d++) {
      const day = new Date(start); day.setDate(start.getDate() + d);
      if (![1, 3, 5].includes(day.getDay())) continue;
      const [name, exs] = plan[k % 3];
      const week = Math.floor(k / 3);
      const w = App.store.create({
        name, date: App.fmt.iso(day), finished: true, demo: true,
        exercises: exs.map(([n, base, inc, reps]) => ({
          name: n, comment: '',
          sets: reps.map((r, i) => ({ reps: r + (week % 2 && i === 0 ? 1 : 0), weight: base ? base + inc * week + i * inc * 2 : 0, done: true }))
        }))
      });
      w.createdAt = day.getTime();
      k++;
    }
    App.store.save();
  };

  App.boot = async function () {
    App.store.load();
    App.store.onStatus = () => { if (App.route.name === 'settings') App.render(); };
    document.addEventListener('click', delegate);
    window.addEventListener('resize', () => { clearTimeout(App._rz); App._rz = setTimeout(() => resizeFn && resizeFn(), 120); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !App.$('#sheet').hidden) App.sheet.close(); });
    App.$('#timer-add').onclick = () => App.timer.add(15);
    App.$('#timer-stop').onclick = () => App.timer.stop();
    App.$('#timer-main').onclick = () => App.timer.picker();
    App.timer.restore();
    App.render();

    if (window.claude && window.claude.use) {
      // Усередині Claude: файл-експорт і хмарне збереження.
      window.claude.use('downloads').then(d => { App.downloads = d; }).catch(() => {});
      App.remote.init(() => App.render());
    } else if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  };

  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', App.boot) : App.boot();
})();
