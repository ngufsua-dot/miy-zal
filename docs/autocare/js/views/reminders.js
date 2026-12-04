/* Нагадування: автоматичні (з журналу ТО, документів, сезонні шини) і власні, за датою та/або пробігом. */
'use strict';
A.V = A.V || {};

A.V.reminders = {
  render: function () {
    var car = A.car();
    var items = A.dueItems(car);
    var off = A.ofCar('reminders', car).filter(function (r) { return r.enabled === false || r.done; });
    var h = '<header class="top"><button type="button" class="icon-btn" data-back aria-label="Назад">' + A.icon('back') + '</button><div class="grow"><small class="eyebrow">' + A.esc(A.carName(car)) + '</small><h1>Нагадування</h1></div>' +
      '<button type="button" class="icon-btn" data-act="ics-all" aria-label="Додати в Календар">' + A.icon('cal') + '</button></header>';
    if (!A.state.settings.notify) h += '<button type="button" class="banner tap" data-go="profile"><span>🔔</span><div class="grow"><b>Сповіщення вимкнено</b><small>Увімкніть у Профілі, або додайте нагадування в Календар iPhone (кнопка 📅 угорі).</small></div></button>';
    var groups = [[2, 'Прострочено'], [1, 'Скоро'], [0, 'Заплановано']];
    if (!items.length) h += A.empty('🔔', 'Активних нагадувань немає', 'Вони з\'являються автоматично із записів ТО та документів. Можна додати й власне.');
    groups.forEach(function (g) {
      var list = items.filter(function (i) { return i.status === g[0]; });
      if (!list.length) return;
      h += '<div class="grp-h"><span>' + A.statusDot(g[0]) + ' ' + g[1] + '</span><span>' + list.length + '</span></div><div class="list">' + list.map(function (i) {
        var r = i.r, c = r.category ? A.svc(r.category) : null, t = A.rtype(r.type);
        var meta = [];
        if (r.dueMileage) meta.push('при ' + A.dist(r.dueMileage) + (i.est ? ' (≈ ' + A.fmtDate(i.est) + ')' : ''));
        if (r.dueDate) meta.push('до ' + A.fmtDate(r.dueDate, true));
        return '<div class="row-item rem"><button type="button" class="rem-main" data-act="edit-rem" data-id="' + r.id + '">' + A.badge(c ? c.icon : t.icon, c ? c.color : '#8e8e93') +
          '<div class="grow"><b>' + A.esc(r.title) + (r.autoKey ? ' <i class="auto">авто</i>' : '') + '</b><small class="' + (i.status === 2 ? 'danger-text' : i.status === 1 ? 'warn-text' : 'muted') + '">' + A.esc(A.remainingText(i)) + '</small><small class="muted">' + meta.join(' · ') + '</small></div></button>' +
          '<button type="button" class="icon-btn sm done-btn" data-act="done-rem" data-id="' + r.id + '" aria-label="Виконано">' + A.icon('check') + '</button></div>';
      }).join('') + '</div>';
    });
    if (off.length) {
      h += '<div class="grp-h"><span>Виконані та вимкнені</span><span>' + off.length + '</span></div><div class="list dim">' + off.map(function (r) {
        return '<button type="button" class="row-item" data-act="edit-rem" data-id="' + r.id + '">' + A.badge(r.done ? '✓' : '⏸', '#8e8e93') + '<div class="grow"><b>' + A.esc(r.title) + '</b><small class="muted">' + (r.done ? 'виконано' : 'вимкнено') + (r.dueDate ? ' · ' + A.fmtDate(r.dueDate, true) : '') + (r.dueMileage ? ' · ' + A.dist(r.dueMileage) : '') + '</small></div></button>';
      }).join('') + '</div>';
    }
    return h + '<button type="button" class="fab" data-act="add-rem" aria-label="Нове нагадування">' + A.icon('plus') + '</button>';
  },
  bind: function () {}
};

A.forms = A.forms || {};
A.forms.reminder = function (r) {
  var car = A.car(), isNew = !r, S = A.state.settings;
  r = r || { title: '', type: 'custom', category: null, dueDate: A.addMonths(A.today(), 1), dueMileage: null, daysBefore: S.daysBefore, kmBefore: S.kmBefore, repeatMonths: 0, repeatKm: 0, enabled: true, done: false, note: '' };
  var auto = !!r.autoKey;
  var body = '<form class="form" onsubmit="return false">' +
    (auto ? '<div class="note">' + A.icon('info') + '<span>Автоматичне нагадування' + (r.autoKey.indexOf('maint:') === 0 ? ' із журналу ТО. Дата й пробіг оновлюються після нового запису цієї категорії.' : r.autoKey.indexOf('doc:') === 0 ? ' з документа. Термін змінюється в документі.' : ' про сезонну заміну шин. Дати — у Профілі.') + '</span></div>' : '') +
    '<div class="group">' + A.f.text('title', 'Назва', r.title, 'Напр. «Перевірити тиск у шинах»', auto ? 'readonly' : '') +
    (auto ? '' : A.f.select('type', 'Тип', r.type, A.REMINDER.map(function (t) { return [t.id, t.icon + ' ' + t.title]; }))) + '</div>' +
    '<div class="group"><div class="card-h"><b>Коли</b><small class="muted">дата, пробіг або обидва — що настане раніше</small></div><div class="two">' +
    A.f.date('dueDate', 'Дата', r.dueDate, auto ? 'readonly' : '') + A.f.num('dueMileage', 'Пробіг', A.inDist(r.dueMileage), A.distUnit(), auto ? 'readonly' : '') + '</div>' +
    '<div class="two">' + A.f.num('daysBefore', 'Попередити за', r.daysBefore, 'днів') + A.f.num('kmBefore', 'або за', A.inDist(r.kmBefore), A.distUnit()) + '</div></div>' +
    (auto ? '' : '<div class="group"><div class="card-h"><b>Повтор</b><small class="muted">після «Виконано» переноситься</small></div><div class="two">' + A.f.num('repeatMonths', 'Кожні', r.repeatMonths || null, 'міс') + A.f.num('repeatKm', 'або кожні', A.inDist(r.repeatKm) || null, A.distUnit()) + '</div></div>') +
    '<div class="group">' + A.f.toggle('enabled', 'Увімкнено', r.enabled !== false) + (r.done ? A.f.toggle('done', 'Виконано', true) : '') + A.f.area('note', 'Нотатка', r.note) + '</div>' +
    (isNew ? '' : '<div class="row gap wrap"><button type="button" class="btn sm" id="r-ics">' + A.icon('cal') + 'В Календар iPhone</button>' + (auto ? '' : '<button type="button" class="btn sm ghost danger-text" id="r-del">' + A.icon('trash') + 'Видалити</button>') + '</div>') + '</form>';
  A.sheet({
    title: isNew ? 'Нове нагадування' : 'Нагадування', save: 'Зберегти', full: true, body: body,
    onOpen: function (s) {
      var ics = s.el.querySelector('#r-ics'), del = s.el.querySelector('#r-del');
      if (ics) ics.onclick = function () { A.exportIcs([r]); };
      if (del) del.onclick = function () {
        A.confirm('Видалити нагадування?', '', 'Видалити', true).then(function (ok) { if (!ok) return; A.remove('reminders', r.id); s.close(); A.commit(car); });
      };
    },
    onSave: function (s) {
      var d = A.formData(s.el);
      if (!auto && !d.title) return A.invalid(s.el, 'title', 'Вкажіть назву');
      if (!auto && !d.dueDate && d.dueMileage == null) return A.invalid(s.el, 'dueDate', 'Вкажіть дату або пробіг');
      var rec = isNew ? { id: A.uid(), carId: car.id, createdAt: A.today() } : r;
      if (!auto) Object.assign(rec, { title: d.title, type: d.type, dueDate: d.dueDate || null, dueMileage: A.fromDist(d.dueMileage), repeatMonths: d.repeatMonths || 0, repeatKm: A.fromDist(d.repeatKm) || 0 });
      Object.assign(rec, { daysBefore: d.daysBefore || 0, kmBefore: A.fromDist(d.kmBefore) || 0, enabled: d.enabled, note: d.note });
      if ('done' in d) rec.done = d.done;
      if (isNew) A.state.reminders.push(rec);
      A.commit(car);
      A.toast(isNew ? 'Нагадування створено' : 'Збережено');
    }
  });
};

A.doneReminder = function (id) {
  var r = A.find('reminders', id), car = A.car();
  if (!r) return;
  if (r.type === 'maintenance' && r.category && r.autoKey) {
    // Для ТО «виконано» = новий запис у журналі, від якого рахується наступне.
    return A.actions(r.title, [
      { label: 'Додати запис ТО (рекомендовано)', fn: function () { A.forms.maint(null, r.category); } },
      { label: 'Просто позначити виконаним', fn: function () { r.done = true; A.commit(car); A.toast('Позначено виконаним'); } }
    ]);
  }
  var res = A.completeReminder(r, car);
  A.commit(car);
  A.toast(res === 'перенесено' ? 'Виконано. Наступне — ' + (r.dueDate ? A.fmtDate(r.dueDate, true) : A.dist(r.dueMileage)) : 'Позначено виконаним', res === 'виконано' ? { label: 'Скасувати', fn: function () { r.done = false; A.commit(car); } } : null);
};
