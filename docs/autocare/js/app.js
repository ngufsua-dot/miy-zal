/* Маршрутизація, делегування подій, тема, запуск. */
'use strict';
(function () {
  var view = document.getElementById('view');
  var ROUTES = {
    home: ['home', 'home'], maint: ['maint', 'maint'], exp: ['exp', 'exp'], car: ['car', 'car'], profile: ['profile', 'profile'],
    reminders: ['reminders', 'home'], docs: ['docs', 'car'], doc: ['doc', 'car']
  };
  ROUTES['maint/'] = ['maintDetail', 'maint'];

  function parse() {
    var h = (location.hash || '#/home').replace(/^#\/?/, '');
    var parts = h.split('/'), name = parts[0] || 'home', arg = parts[1] || null;
    if (name === 'maint' && arg) return { v: 'maintDetail', tab: 'maint', arg: arg };
    var r = ROUTES[name] || ROUTES.home;
    return { v: r[0], tab: r[1], arg: arg };
  }
  var current = null;
  A.go = function (path) { if (location.hash === '#/' + path) A.refresh(); else location.hash = '#/' + path; };
  A.refresh = function (keepScroll) {
    var r = parse(), y = window.scrollY, same = current && current.v === r.v && current.arg === r.arg;
    current = r;
    var V = A.V[r.v];
    view.innerHTML = V.render(r.arg);
    if (V.bind) V.bind(view, r.arg);
    document.querySelectorAll('.nav button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === r.tab); });
    window.scrollTo(0, same || keepScroll ? y : 0);
  };
  window.addEventListener('hashchange', function () { A.refresh(); });

  /* Єдина точка фіксації змін. */
  A.commit = function (car, noSync) {
    if (!noSync) { if (car) A.syncCar(car); else A.syncAll(); }
    A.save();
    A.refresh(true);
    A.checkNotifications();
  };

  // Делегування подій
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-go],[data-act],[data-back],[data-tab]');
    if (!t || t.disabled) return;
    if (t.dataset.tab) { A.go(t.dataset.tab); return; }
    if (t.hasAttribute('data-back')) { if (history.length > 1) history.back(); else A.go('home'); return; }
    if (t.dataset.go) { A.go(t.dataset.go); return; }
    var id = t.dataset.id, act = t.dataset.act;
    switch (act) {
      case 'add-car': A.forms.car(); break;
      case 'edit-car': A.forms.car(A.car()); break;
      case 'pick-car': A.state.settings.carId = id; A.save(); A.refresh(); A.toast('Обрано ' + A.carName(A.car())); break;
      case 'switch-car': A.switchCar(); break;
      case 'mileage': A.forms.mileage(); break;
      case 'add-maint': A.forms.maint(); break;
      case 'edit-maint': A.forms.maint(A.find('maintenance', id)); break;
      case 'del-maint': A.deleteMaint(id); break;
      case 'add-exp': A.forms.expense(); break;
      case 'add-fuel': A.forms.expense(null, 'fuel'); break;
      case 'edit-exp': A.forms.expense(A.find('expenses', id)); break;
      case 'add-rem': A.forms.reminder(); break;
      case 'edit-rem': A.forms.reminder(A.find('reminders', id)); break;
      case 'done-rem': case 'done-next': A.doneReminder(id); break;
      case 'add-doc': A.forms.doc(); break;
      case 'edit-doc': A.forms.doc(A.find('documents', id)); break;
      case 'del-doc': A.deleteDoc(id); break;
      case 'ics-all': A.exportIcs(A.state.reminders.filter(function (r) { return r.enabled !== false && !r.done && (r.dueDate || r.dueMileage); })); break;
      case 'notify-on':
        A.enableNotifications().then(function (p) {
          if (p === 'install') A.toast('Спершу додайте AutoCare на початковий екран');
          else if (p === 'denied') A.toast('Сповіщення заборонено в налаштуваннях');
          else if (p === 'unsupported') A.toast('Браузер не підтримує сповіщення');
          A.refresh(true);
        });
        break;
      case 'notify-off': A.state.settings.notify = false; A.save(); A.refresh(true); break;
      case 'report': A.showReport(); break;
      case 'backup': A.makeBackup(); break;
      case 'clear-demo':
        A.confirm('Видалити демо-дані?', 'Демонстраційний автомобіль і всі його записи зникнуть. Ваші дані залишаться.', 'Видалити', true).then(function (ok) {
          if (!ok) return; A.clearDemo(); A.refresh(); A.toast('Демо-дані видалено');
        });
        break;
      case 'load-demo': A.seedDemo(); A.commit(null); A.go('home'); break;
      case 'wipe':
        A.confirm('Видалити всі дані?', 'Усі автомобілі, записи, витрати, документи й фото буде видалено з цього пристрою.', 'Видалити все', true).then(function (ok) {
          if (!ok) return;
          ['cars', 'maintenance', 'expenses', 'reminders', 'documents'].forEach(function (k) { A.state[k] = []; });
          A.state.settings.carId = ''; A.state.notified = {};
          A.clearFiles(); A.saveNow(); A.go('home'); A.toast('Дані видалено');
        });
        break;
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') A.closeTopSheet(); });

  // Тема
  var mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  A.applyTheme = function () {
    var S = A.state.settings, dark = S.theme === 'dark' || (S.theme === 'system' && mq && mq.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.dataset.accent = S.accent;
    var m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = dark ? '#000000' : '#f2f2f7';
  };
  if (mq && mq.addEventListener) mq.addEventListener('change', A.applyTheme);

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { A.syncAll(); A.refresh(true); A.checkNotifications(); }
  });

  // Запуск
  A.load().then(function () {
    if (!A.state.settings.seeded) {
      A.state.settings.seeded = true;
      if (!A.state.cars.length) A.seedDemo();
    }
    A.syncAll();
    A.applyTheme();
    A.saveNow();
    A.refresh();
    document.body.classList.add('ready');
    A.checkNotifications();
  });

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
