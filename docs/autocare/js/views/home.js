/* Головна: картка авто зі станом, наступне ТО, нагадування, витрати місяця, останні записи. */
'use strict';
A.V = A.V || {};

A.carHeader = function (title) {
  var car = A.car(), n = A.state.cars.length;
  return '<header class="top"><div class="grow"><small class="eyebrow">' + A.esc(title) + '</small>' +
    (car ? '<button type="button" class="car-switch" data-act="switch-car">' + A.esc(A.carName(car)) + (n > 1 ? A.icon('chevDown') : '') + '</button>' : '<h1>AutoCare</h1>') +
    '</div>' + (car ? '<button type="button" class="icon-btn" data-go="reminders" aria-label="Нагадування">' + A.icon('bell') + (A.health(car) ? '<i class="bell-dot ' + A.STATUS[A.health(car)].c + '"></i>' : '') + '</button>' : '') + '</header>';
};

A.carVisual = function (car, cls) {
  return '<div class="car-vis ' + (cls || '') + '">' + (car.photoId ? '<img alt="" data-img="' + car.photoId + '">' : '<span>🚗</span>') + '</div>';
};

A.V.home = {
  render: function () {
    var car = A.car();
    if (!car) {
      return A.carHeader('Вітаємо') + A.empty('🚗', 'Додайте свій автомобіль', 'Ведіть історію обслуговування, отримуйте нагадування про ТО та рахуйте витрати.',
        '<button type="button" class="btn primary" data-act="add-car">' + A.icon('plus') + 'Додати автомобіль</button>');
    }
    var health = A.health(car), items = A.dueItems(car), next = A.nextService(car);
    var exps = A.ofCar('expenses', car), month = exps.filter(function (e) { return A.inPeriod(e.date, 'month'); });
    var prevRef = A.addMonths(A.today().slice(0, 8) + '01', -1), prev = A.sum(exps.filter(function (e) { return A.inPeriod(e.date, 'month', prevRef); }));
    var mSum = A.sum(month), cats = A.byCategory(month).slice(0, 4);
    var recent = A.sortByDate(A.ofCar('maintenance', car)).slice(0, 3);
    var hasDemo = A.state.cars.some(function (c) { return c.demo; });
    var h = A.carHeader(A.STATUS[health].t);

    if (hasDemo) h += '<div class="banner"><span>👀</span><div class="grow"><b>Це демонстраційні дані</b><small>Подивіться, як усе працює, потім видаліть їх і додайте своє авто.</small></div><button type="button" class="btn sm" data-act="clear-demo">Видалити</button></div>';

    h += '<section class="card hero-car st-' + A.STATUS[health].c + '">' + A.carVisual(car) +
      '<div class="hc-body"><div class="row between"><span class="pill ' + A.STATUS[health].c + '">' + A.statusDot(health) + A.STATUS[health].t + '</span>' +
      (car.plate ? '<span class="plate">' + A.esc(car.plate) + '</span>' : '') + '</div>' +
      '<div class="hc-km"><small>Поточний пробіг</small><b>' + A.num(Math.round(A.toDist(car.mileage))) + '<i> ' + A.distUnit() + '</i></b><small>оновлено ' + A.fmtDate(car.mileageDate) + '</small></div>' +
      '<button type="button" class="btn sm" data-act="mileage">' + A.icon('gauge') + 'Оновити пробіг</button></div></section>';

    // Наступне ТО
    h += '<section class="card next"><div class="card-h"><b>Наступне планове ТО</b>' + (next ? '<span class="pill ' + A.STATUS[next.status].c + '">' + A.STATUS[next.status].t + '</span>' : '') + '</div>';
    if (next) {
      var big, sub;
      if (next.kmLeft != null) { big = A.num(Math.round(A.toDist(Math.abs(next.kmLeft)))); sub = next.kmLeft < 0 ? A.distUnit() + ' понад' : A.distUnit(); }
      else { big = String(Math.abs(next.daysLeft)); sub = next.daysLeft < 0 ? 'днів тому' : A.plural(next.daysLeft, 'день', 'дні', 'днів'); }
      var cat = next.r.category ? A.svc(next.r.category) : null;
      h += '<div class="next-row">' + A.ring(next.progress != null ? next.progress : next.status === 2 ? 1 : next.status === 1 ? 0.85 : 0.4, next.status, big, sub) +
        '<div class="grow"><div class="row gap">' + (cat ? A.badge(cat.icon, cat.color, 'sm') : '') + '<b>' + A.esc(next.r.title) + '</b></div>' +
        '<p class="muted">' + A.esc(A.remainingText(next)) + '</p>' +
        (next.r.dueMileage ? '<small class="muted">при ' + A.dist(next.r.dueMileage) + (next.est ? ' · орієнтовно ' + A.fmtDate(next.est) : '') + '</small>' : '') +
        (next.r.dueDate ? '<small class="muted">до ' + A.fmtDate(next.r.dueDate, true) + '</small>' : '') +
        '</div></div><div class="row gap"><button type="button" class="btn sm primary" data-act="done-next" data-id="' + next.r.id + '">' + A.icon('check') + 'Виконано</button>' +
        '<button type="button" class="btn sm ghost" data-go="maint">Журнал ТО</button></div>';
    } else {
      h += '<p class="muted">ТО ще не заплановано. Додайте запис про обслуговування — наступне ТО буде розраховано автоматично.</p><button type="button" class="btn sm primary" data-act="add-maint">' + A.icon('plus') + 'Додати запис ТО</button>';
    }
    h += '</section>';

    // Швидкі дії
    h += '<div class="quick"><button type="button" class="qa" data-act="add-maint"><span>🔧</span>Запис ТО</button><button type="button" class="qa" data-act="add-fuel"><span>⛽</span>Заправка</button><button type="button" class="qa" data-act="add-exp"><span>💳</span>Витрата</button><button type="button" class="qa" data-act="add-rem"><span>🔔</span>Нагадування</button></div>';

    // Нагадування
    var others = items.filter(function (i) { return !next || i.r.id !== next.r.id; }).slice(0, 4);
    h += '<section><div class="sec"><b>Найближчі нагадування</b><button type="button" class="link" data-go="reminders">Усі</button></div>';
    h += others.length ? '<div class="list">' + others.map(A.reminderRow).join('') + '</div>' : '<div class="card muted small">Немає інших активних нагадувань.</div>';
    h += '</section>';

    // Витрати місяця
    var diff = prev ? Math.round((mSum - prev) / prev * 100) : null;
    h += '<section class="card tap" data-go="exp"><div class="card-h"><b>Витрати за ' + A.MONTHS_N[new Date().getMonth()].toLowerCase() + '</b>' + A.icon('chev', 'mut') + '</div>' +
      '<div class="row between wrap"><b class="big-num">' + A.money(mSum) + '</b>' + (diff != null ? '<span class="delta ' + (diff > 0 ? 'up' : 'down') + '">' + (diff > 0 ? '▲ ' : '▼ ') + Math.abs(diff) + '% до минулого місяця</span>' : '') + '</div>' +
      (cats.length ? '<div class="stack">' + cats.map(function (c) { return '<i style="flex:' + c.total + ';background:' + c.cat.color + '"></i>'; }).join('') + '</div><div class="legend">' +
        cats.map(function (c) { return '<span><i style="background:' + c.cat.color + '"></i>' + c.cat.title + ' · ' + A.money(c.total) + '</span>'; }).join('') + '</div>' : '<small class="muted">Цього місяця витрат ще немає.</small>') + '</section>';

    // Останні записи ТО
    if (recent.length) {
      h += '<section><div class="sec"><b>Останнє обслуговування</b><button type="button" class="link" data-go="maint">Усі</button></div><div class="list">' + recent.map(A.maintRow).join('') + '</div></section>';
    }
    return h;
  },
  bind: function (root) {
    A.loadThumbs(root);
  }
};

A.reminderRow = function (i) {
  var r = i.r, ic = r.category ? A.svc(r.category) : null, t = A.rtype(r.type);
  return '<button type="button" class="row-item" data-act="edit-rem" data-id="' + r.id + '">' + A.badge(ic ? ic.icon : t.icon, ic ? ic.color : '#8e8e93') +
    '<div class="grow"><b>' + A.esc(r.title) + '</b><small class="' + (i.status === 2 ? 'danger-text' : i.status === 1 ? 'warn-text' : 'muted') + '">' + A.esc(A.remainingText(i)) + '</small></div>' + A.statusDot(i.status) + '</button>';
};
A.maintRow = function (m) {
  var c = A.svc(m.category), cost = (+m.labor || 0) + (+m.parts || 0);
  return '<button type="button" class="row-item" data-go="maint/' + m.id + '">' + A.badge(c.icon, c.color) +
    '<div class="grow"><b>' + A.esc(m.title || c.title) + '</b><small class="muted">' + A.fmtDate(m.date) + ' · ' + A.dist(m.mileage) + (m.station ? ' · ' + A.esc(m.station) : '') + '</small></div>' +
    (cost ? '<span class="amt">' + A.money(cost) + '</span>' : '') + ((m.files || []).length ? A.icon('clip', 'mut sm') : '') + '</button>';
};
