/* Налаштування: резервна копія (експорт/імпорт JSON), таймер, власні вправи, встановлення на iPhone, очищення. */
(function () {
  const App = (window.App = window.App || {});
  const { esc, fmt, icon } = App;

  App.views.settings = {
    title: 'Налаштування',
    render() {
      const st = App.store.state;
      const size = new Blob([JSON.stringify(st)]).size;
      const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
      return '<header class="top"><button type="button" class="icon-btn" data-back aria-label="Назад">' + icon('back') + '</button><div class="grow"><h1>Налаштування</h1></div></header>' +

        '<section class="panel"><h2 class="sec flat">' + icon('cloud') + ' Збереження даних</h2>' +
        '<p class="muted">' + (App.store.status === 'cloud'
          ? 'Дані зберігаються автоматично на цьому пристрої й у вашому акаунті Claude.'
          : 'Дані зберігаються автоматично на цьому пристрої після кожної зміни.') +
        ' Зараз: ' + st.workouts.length + ' ' + fmt.plural(st.workouts.length, 'тренування', 'тренування', 'тренувань') + ', ' + (size / 1024).toFixed(1) + ' КБ.</p>' +
        '<p class="muted small">Робіть резервну копію раз на тиждень-два: файл можна зберегти у «Файли» чи iCloud і відновити на будь-якому пристрої.</p>' +
        '<div class="row gap wrap"><button type="button" class="btn primary grow" id="exp">' + icon('download') + '<span>Експорт (JSON)</span></button>' +
        '<button type="button" class="btn ghost grow" id="imp">' + icon('upload') + '<span>Імпорт</span></button>' +
        '<button type="button" class="btn ghost grow" id="csv">' + icon('download') + '<span>Таблиця CSV</span></button></div>' +
        '<input type="file" id="imp-file" accept=".json,application/json" hidden></section>' +

        '<section class="panel"><h2 class="sec flat">' + icon('timer') + ' Таймер відпочинку</h2>' +
        '<p class="muted">Типово: <b>' + st.settings.rest + ' с</b>' + (st.settings.autoRest !== false ? ', запускається після кожного виконаного підходу.' : ', вручну.') + '</p>' +
        '<button type="button" class="btn ghost" id="rest">Змінити</button></section>' +

        '<section class="panel"><h2 class="sec flat">Власні вправи</h2>' +
        (st.customExercises.length ? '<div class="list">' + st.customExercises.map(e => '<div class="pick-row"><span class="grow"><b>' + esc(e.name) + '</b><small class="muted">' + esc(e.group) + '</small></span>' +
          '<button type="button" class="icon-btn sm" data-del-c="' + esc(e.name) + '" aria-label="Прибрати">' + icon('trash') + '</button></div>').join('') + '</div>' : '<p class="muted">Поки немає. Створіть у вікні «Додати вправу», ввівши назву, якої немає в списку.</p>') +
        '<div class="row gap"><input id="new-c" type="text" placeholder="Назва нової вправи" class="grow"><button type="button" class="btn primary" id="add-c">' + icon('plus') + '</button></div></section>' +

        (standalone ? '' : '<section class="panel"><h2 class="sec flat">Встановити на iPhone</h2><ol class="steps">' +
          '<li>Відкрийте застосунок у <b>Safari</b>.</li><li>Натисніть кнопку <b>«Поділитися»</b> (квадрат зі стрілкою).</li>' +
          '<li>Виберіть <b>«На початковий екран»</b> і натисніть «Додати».</li></ol>' +
          '<p class="muted small">Іконка з\'явиться поруч з іншими програмами, застосунок відкриватиметься на весь екран і працюватиме без інтернету.</p></section>') +

        '<section class="panel"><h2 class="sec flat">Дані</h2><div class="row gap wrap">' +
        (st.workouts.length ? '' : '<button type="button" class="btn ghost grow" id="demo">Додати приклад даних</button>') +
        (st.workouts.some(w => w.demo) ? '<button type="button" class="btn ghost grow" id="undemo">Прибрати приклад</button>' : '') +
        '<button type="button" class="btn ghost danger-text grow" id="clear">' + icon('trash') + '<span>Видалити всі дані</span></button></div></section>' +
        '<p class="muted small center">Мій зал · версія ' + App.VERSION + '</p>';
    },
    mount(root) {
      const file = App.$('#imp-file', root);
      App.$('#exp', root).onclick = () => App.saveFile('gym-backup-' + App.today() + '.json', App.store.exportJSON(), 'application/json');
      App.$('#csv', root).onclick = () => App.saveFile('gym-workouts-' + App.today() + '.csv', toCSV(), 'text/csv');
      App.$('#imp', root).onclick = () => file.click();
      file.onchange = () => {
        const f = file.files[0];
        if (!f) return;
        f.text().then(text => {
          file.value = '';
          let count;
          try { count = App.normalize(JSON.parse(text)).workouts.length; } catch (e) { App.toast('Це не схоже на файл резервної копії'); return; }
          App.sheet.open('<h3 class="sheet-title">Імпорт резервної копії</h3><p class="muted">У файлі ' + count + ' ' + fmt.plural(count, 'тренування', 'тренування', 'тренувань') + '.</p>' +
            '<button type="button" class="btn primary wide" id="im-merge">Об\'єднати з поточними даними</button>' +
            '<button type="button" class="btn ghost danger-text wide" id="im-rep">Замінити всі поточні дані</button>' +
            '<button type="button" class="btn ghost wide" data-close>Скасувати</button>', p => {
              App.$('#im-merge', p).onclick = () => { App.store.importJSON(text, 'merge'); App.sheet.close(); App.render(); App.toast('Імпортовано'); };
              App.$('#im-rep', p).onclick = () => { App.store.importJSON(text, 'replace'); App.sheet.close(); App.render(); App.toast('Дані замінено'); };
            });
        });
      };
      App.$('#rest', root).onclick = App.timer.picker;
      App.$$('[data-del-c]', root).forEach(b => (b.onclick = () => { App.store.removeCustomExercise(b.dataset.delC); App.render(); }));
      const nc = App.$('#new-c', root);
      App.$('#add-c', root).onclick = () => { if (nc.value.trim()) { App.store.addCustomExercise(nc.value); App.render(); App.toast('Вправу додано'); } };
      nc.onkeydown = e => { if (e.key === 'Enter') App.$('#add-c', root).click(); };
      const demo = App.$('#demo', root);
      if (demo) demo.onclick = () => { App.demo(); App.go('home', {}, true); };
      const undemo = App.$('#undemo', root);
      if (undemo) undemo.onclick = () => { App.store.state.workouts = App.store.state.workouts.filter(w => !w.demo); App.store.save(); App.render(); App.toast('Приклад прибрано'); };
      App.$('#clear', root).onclick = () => App.confirm('Видалити всі дані?', 'Усі тренування й власні вправи буде видалено з цього пристрою. Радимо спершу зробити експорт.', 'Видалити все', () => {
        App.store.clearAll(); App.go('home', {}, true); App.toast('Усі дані видалено');
      }, true);
    }
  };

  function toCSV() {
    const q = v => '"' + String(v).replace(/"/g, '""') + '"';
    const lines = [['Дата', 'Тренування', 'Вправа', 'Підхід', 'Повтори', 'Вага (кг)', 'Виконано', 'Коментар'].map(q).join(',')];
    App.store.sorted().slice().reverse().forEach(w => w.exercises.forEach(e => e.sets.forEach((s, i) =>
      lines.push([w.date, w.name, e.name, i + 1, s.reps, s.weight, s.done ? 'так' : 'ні', i === 0 ? e.comment : ''].map(q).join(',')))));
    return '﻿' + lines.join('\n');
  }

  /** Зберегти файл: у Claude — через вбудоване збереження; у браузері — звичайне завантаження; інакше — показати текст для копіювання. */
  App.saveFile = async function (name, text, type) {
    if (App.downloads) {
      try { await App.downloads.save({ filename: name, data: new Blob([text], { type }) }); App.toast('Файл збережено'); return; }
      catch (e) { if (e && e.code === 'declined') return; }
    }
    if (!window.claude) {
      try {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([text], { type }));
        a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        return;
      } catch (e) {}
    }
    App.sheet.open('<h3 class="sheet-title">Скопіюйте резервну копію</h3><p class="muted small">Збережіть цей текст у нотатки або файл ' + esc(name) + '.</p>' +
      '<textarea class="mono" rows="10" readonly id="exp-t">' + esc(text) + '</textarea><button type="button" class="btn primary wide" id="cp">Скопіювати</button>', p => {
        App.$('#cp', p).onclick = () => {
          const t = App.$('#exp-t', p); t.select();
          (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => App.toast('Скопійовано'), () => { document.execCommand && document.execCommand('copy'); App.toast('Виділено — скопіюйте'); });
        };
      });
  };
})();
