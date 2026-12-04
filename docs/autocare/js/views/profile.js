/* Профіль: оформлення, одиниці, валюта, сповіщення, резервна копія, звіт PDF, демо-дані. */
'use strict';
A.V = A.V || {};

A.V.profile = {
  render: function () {
    var S = A.state.settings, st = A.state;
    var perm = A.permission(), standalone = A.isStandalone(), ios = A.isIOS();
    var counts = st.maintenance.length + ' ТО · ' + st.expenses.length + ' витрат · ' + st.documents.length + ' документів';
    var h = '<header class="top"><div class="grow"><small class="eyebrow">AutoCare</small><h1>Профіль</h1></div></header>';

    if (ios && !standalone) {
      h += '<section class="card install"><div class="row gap">' + A.badge('📲', '#0a84ff') + '<div class="grow"><b>Встановіть на iPhone</b><small class="muted">Safari → кнопка «Поділитися» ' + A.icon('share', 'sm inline') + ' → «На початковий екран». Тоді AutoCare відкриватиметься як програма, працюватиме офлайн і зможе надсилати сповіщення.</small></div></div></section>';
    }

    h += '<div class="sec"><b>Оформлення</b></div><section class="card form">' +
      '<div class="fld"><span>Тема</span>' + A.f.seg('theme', S.theme, [['system', 'Системна'], ['light', 'Світла'], ['dark', 'Темна']]) + '</div>' +
      '<div class="fld"><span>Акцентний колір</span>' + A.f.seg('accent', S.accent, [['blue', 'Синій'], ['orange', 'Помаранчевий']]) + '</div></section>';

    h += '<div class="sec"><b>Одиниці виміру</b></div><section class="card form">' +
      '<div class="fld"><span>Відстань</span>' + A.f.seg('distance', S.distance, [['km', 'Кілометри'], ['mi', 'Милі']]) + '</div>' +
      '<div class="fld"><span>Об\'єм</span>' + A.f.seg('volume', S.volume, [['l', 'Літри'], ['gal', 'Галони (US)']]) + '</div>' +
      '<div class="fld"><span>Валюта</span>' + A.f.seg('currency', S.currency, Object.keys(A.CURRENCY).map(function (k) { return [k, A.CURRENCY[k][0] + ' ' + k]; })) + '</div></section>';

    // Сповіщення
    var nState = perm === 'granted' && S.notify ? '<span class="pill ok">Увімкнено</span>' : perm === 'denied' ? '<span class="pill over">Заборонено</span>' : '';
    h += '<div class="sec"><b>Нагадування й сповіщення</b></div><section class="card form">' +
      '<div class="row between gap"><div class="grow"><b>Сповіщення</b><small class="muted block">' +
      (perm === 'unsupported' ? (ios && !standalone ? 'На iPhone доступні лише після додавання на початковий екран (iOS 16.4+).' : 'Цей браузер не підтримує сповіщення.') :
        perm === 'denied' ? 'Дозвольте в Параметрах iPhone → Сповіщення → AutoCare.' : 'Показуються, коли ви відкриваєте застосунок, а на іконці — значок із кількістю термінових справ.') + '</small></div>' +
      (nState || '<button type="button" class="btn sm primary" data-act="notify-on"' + (perm === 'unsupported' || perm === 'denied' ? ' disabled' : '') + '>Увімкнути</button>') + '</div>' +
      (perm === 'granted' && S.notify ? '<button type="button" class="link" data-act="notify-off">Вимкнути сповіщення</button>' : '') +
      '<div class="note">' + A.icon('info') + '<span>iPhone не дає вебзастосункам будити себе за розкладом без сервера. Щоб нагадування спрацювало, навіть коли AutoCare закрито, додайте його в <b>Календар</b> — з будильником.</span></div>' +
      '<button type="button" class="btn" data-act="ics-all">' + A.icon('cal') + 'Додати всі нагадування в Календар</button>' +
      '<div class="two">' + A.f.num('daysBefore', 'Попереджати за', S.daysBefore, 'днів') + A.f.num('kmBefore', 'або за', A.inDist(S.kmBefore), A.distUnit()) + '</div>' +
      A.f.toggle('seasonal', 'Сезонна заміна шин', S.seasonal, 'Нагадування про зимові й літні шини') +
      '<div class="two"' + (S.seasonal ? '' : ' hidden') + ' id="season-dates">' + A.f.date('winter', 'Зимові з', new Date().getFullYear() + '-' + S.winter) + A.f.date('summer', 'Літні з', new Date().getFullYear() + '-' + S.summer) + '</div></section>';

    h += '<div class="sec"><b>Дані</b><small class="muted">' + counts + '</small></div><section class="card list-in">' +
      '<button type="button" class="row-item" data-act="report">' + A.badge('📄', '#ff453a') + '<div class="grow"><b>Звіт PDF</b><small class="muted">Історія ТО й витрат для продажу авто чи СТО</small></div>' + A.icon('chev', 'mut') + '</button>' +
      '<button type="button" class="row-item" data-act="backup">' + A.badge('💾', '#32d74b') + '<div class="grow"><b>Створити резервну копію</b><small class="muted">JSON-файл з усіма даними й фото' + (S.lastBackup ? ' · остання ' + A.fmtDate(S.lastBackup, true) : '') + '</small></div>' + A.icon('chev', 'mut') + '</button>' +
      '<label class="row-item">' + A.badge('📥', '#0a84ff') + '<div class="grow"><b>Відновити з копії</b><small class="muted">Об\'єднати з поточними або замінити</small></div>' + A.icon('chev', 'mut') + '<input type="file" id="restore" accept="application/json,.json" hidden></label>' +
      (st.cars.some(function (c) { return c.demo; }) ? '<button type="button" class="row-item" data-act="clear-demo">' + A.badge('🧹', '#ff9f0a') + '<div class="grow"><b>Видалити демо-дані</b><small class="muted">Залишаться лише ваші записи</small></div></button>' :
        '<button type="button" class="row-item" data-act="load-demo">' + A.badge('👀', '#8e8e93') + '<div class="grow"><b>Показати демо-дані</b><small class="muted">Приклад авто з історією</small></div></button>') +
      '<button type="button" class="row-item" data-act="wipe">' + A.badge('⚠️', '#ff453a') + '<div class="grow"><b class="danger-text">Видалити всі дані</b></div></button>' +
      '</section>';
    h += '<p class="muted small center">Усі дані зберігаються лише на цьому пристрої. Робіть резервну копію раз на місяць.<br>AutoCare · вебверсія ' + (window.AC_VERSION || 'dev') + '</p>';
    return h;
  },
  bind: function (root) {
    var S = A.state.settings;
    A.bindSeg(root, function (n, v) {
      S[n] = v;
      A.save();
      if (n === 'theme' || n === 'accent') A.applyTheme();
      A.refresh();
    });
    root.querySelectorAll('[name=daysBefore],[name=kmBefore]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var d = A.formData(root);
        S.daysBefore = d.daysBefore || 0; S.kmBefore = A.fromDist(d.kmBefore) || 0;
        A.state.reminders.forEach(function (r) { if (r.autoKey && r.autoKey.indexOf('maint:') === 0) { r.daysBefore = S.daysBefore; r.kmBefore = S.kmBefore; } });
        A.commit(null, true);
        A.toast('Збережено');
      });
    });
    var seas = root.querySelector('[name=seasonal]');
    seas.addEventListener('change', function () { S.seasonal = seas.checked; root.querySelector('#season-dates').hidden = !seas.checked; A.syncAll(); A.commit(null, true); });
    ['winter', 'summer'].forEach(function (n) {
      root.querySelector('[name=' + n + ']').addEventListener('change', function (e) { if (e.target.value) { S[n] = e.target.value.slice(5); A.syncAll(); A.commit(null, true); A.toast('Збережено'); } });
    });
    var rs = root.querySelector('#restore');
    rs.addEventListener('change', function () {
      var f = rs.files[0]; rs.value = '';
      if (!f) return;
      f.text().then(function (t) {
        var json;
        try { json = JSON.parse(t); if (json.app !== 'AutoCare') throw 0; } catch (e) { return A.toast('Це не резервна копія AutoCare'); }
        var n = (json.data.cars || []).length;
        A.actions('Копія від ' + (json.exportedAt ? A.fmtShortDate(json.exportedAt.slice(0, 10)) : '?') + ': ' + n + ' авто, ' + (json.data.maintenance || []).length + ' ТО, ' + (json.data.expenses || []).length + ' витрат', [
          { label: 'Об\'єднати з поточними даними', fn: function () { A.importBackup(json, 'merge').then(function () { A.refresh(); A.toast('Дані об\'єднано'); }); } },
          { label: 'Замінити всі дані', danger: true, fn: function () { A.importBackup(json, 'replace').then(function () { A.applyTheme(); A.refresh(); A.toast('Дані відновлено'); }); } }
        ]);
      });
    });
  }
};

A.makeBackup = function () {
  A.toast('Готуємо копію…');
  A.exportBackup(true).then(function (b) {
    var blob = new Blob([JSON.stringify(b)], { type: 'application/json' });
    A.state.settings.lastBackup = A.today();
    A.save();
    return A.shareFile(blob, 'AutoCare-backup-' + A.today() + '.json', 'Резервна копія AutoCare');
  }).then(function () { A.refresh(); });
};
