/* Бізнес-логіка: дати, одиниці, розрахунок наступного ТО, стан авто, автонагадування, аналітика витрат. */
'use strict';
var A = window.A || (window.A = {});

(function () {
  var S = function () { return A.state.settings; };
  var DAY = 86400000;

  // ---------- Дати ----------
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  A.iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  A.today = function () { return A.iso(new Date()); };
  A.parse = function (s) { if (!s) return null; var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); };
  A.addDays = function (s, n) { var d = A.parse(s); d.setDate(d.getDate() + n); return A.iso(d); };
  A.addMonths = function (s, n) {
    var d = A.parse(s), day = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth() + n);
    var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last));
    return A.iso(d);
  };
  A.daysBetween = function (a, b) { return Math.round((A.parse(b) - A.parse(a)) / DAY); };

  var MONTHS = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
  var MONTHS_N = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
  var MONTHS_S = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
  A.MONTHS_N = MONTHS_N; A.MONTHS_S = MONTHS_S;
  A.fmtDate = function (s, withYear) {
    if (!s) return '—';
    var d = A.parse(s), y = d.getFullYear();
    var show = withYear !== false && (withYear === true || y !== new Date().getFullYear());
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + (show ? ' ' + y : '');
  };
  A.fmtShortDate = function (s) { if (!s) return '—'; var d = A.parse(s); return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear(); };
  A.monthTitle = function (ym) { var p = ym.split('-'); return MONTHS_N[+p[1] - 1] + ' ' + p[0]; };

  A.plural = function (n, one, few, many) {
    var a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b === 1) return one;
    if (b >= 2 && b <= 4) return few;
    return many;
  };
  A.fmtDays = function (n) { return n + ' ' + A.plural(n, 'день', 'дні', 'днів'); };

  // ---------- Числа й одиниці ----------
  var nf0 = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 });
  var nf1 = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1 });
  var nf2 = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 2 });
  A.num = function (n, digits) { return (digits === 2 ? nf2 : digits === 1 ? nf1 : nf0).format(n || 0); };
  A.cur = function () { return (A.CURRENCY[S().currency] || A.CURRENCY.UAH)[0]; };
  A.money = function (n, digits) { return A.num(n, digits) + ' ' + A.cur(); };
  A.KM_PER_MI = 1.609344; A.L_PER_GAL = 3.785411784;
  A.distUnit = function () { return S().distance === 'mi' ? 'миль' : 'км'; };
  A.volUnit = function () { return S().volume === 'gal' ? 'гал' : 'л'; };
  A.toDist = function (km) { return km == null ? null : S().distance === 'mi' ? km / A.KM_PER_MI : km; };
  A.fromDist = function (v) { return v == null || v === '' || isNaN(v) ? null : Math.round(S().distance === 'mi' ? v * A.KM_PER_MI : +v); };
  A.toVol = function (l) { return l == null ? null : S().volume === 'gal' ? l / A.L_PER_GAL : l; };
  A.fromVol = function (v) { return v == null || v === '' || isNaN(v) ? null : S().volume === 'gal' ? v * A.L_PER_GAL : +v; };
  A.dist = function (km) { return A.num(Math.round(A.toDist(km))) + ' ' + A.distUnit(); };
  A.inDist = function (km) { return km == null ? '' : Math.round(A.toDist(km)); };

  // ---------- Вибірки ----------
  A.car = function () {
    var st = A.state, id = st.settings.carId;
    return st.cars.find(function (c) { return c.id === id; }) || st.cars[0] || null;
  };
  A.carName = function (c) { return c ? (c.brand + ' ' + c.model).trim() : ''; };
  A.ofCar = function (key, car) {
    car = car || A.car();
    if (!car) return [];
    return A.state[key].filter(function (x) { return x.carId === car.id; });
  };
  A.sortByDate = function (list) {
    return list.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (b.mileage || 0) - (a.mileage || 0); });
  };
  A.find = function (key, id) { return A.state[key].find(function (x) { return x.id === id; }); };
  A.remove = function (key, id) { A.state[key] = A.state[key].filter(function (x) { return x.id !== id; }); };

  // ---------- Пробіг ----------
  A.FALLBACK_DAILY = 40;
  A.dailyKm = function (car) {
    var pts = A.ofCar('maintenance', car).map(function (m) { return { d: m.date, km: m.mileage }; });
    A.ofCar('expenses', car).forEach(function (e) { if (e.mileage) pts.push({ d: e.date, km: e.mileage }); });
    (car.history || []).forEach(function (h) { pts.push({ d: h.date, km: h.km }); });
    if (car.purchaseMileage != null) pts.push({ d: car.purchaseDate || car.createdAt, km: car.purchaseMileage });
    pts = pts.filter(function (p) { return p.d && p.km < car.mileage; }).sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    if (!pts.length) return null;
    var days = A.daysBetween(pts[0].d, car.mileageDate), km = car.mileage - pts[0].km;
    if (days < 14 || km <= 0) return null;
    return km / days;
  };
  A.estimateDate = function (target, car) {
    var d = A.dailyKm(car);
    if (target <= car.mileage || !d) return null;
    var days = (target - car.mileage) / d;
    return days < 3650 ? A.addDays(car.mileageDate, Math.round(days)) : null;
  };

  // ---------- Наступне ТО ----------
  A.lastRecord = function (cat, car, exclude) {
    return A.sortByDate(A.ofCar('maintenance', car).filter(function (m) { return m.category === cat && m.id !== exclude; }))[0] || null;
  };
  A.suggestNext = function (cat, date, mileage, car, exclude) {
    var c = A.svc(cat);
    if (cat === 'other' || !date) return { date: null, mileage: null, history: false };
    var pts = A.ofCar('maintenance', car).filter(function (m) { return m.category === cat && m.id !== exclude; }).map(function (m) { return { d: m.date, km: m.mileage }; });
    pts.push({ d: date, km: mileage || 0 });
    pts.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
    var kmD = [], dayD = [];
    for (var i = 1; i < pts.length; i++) {
      var k = pts[i].km - pts[i - 1].km, dd = A.daysBetween(pts[i - 1].d, pts[i].d);
      if (k >= 1000) kmD.push(k);
      if (dd >= 30) dayD.push(dd);
    }
    var avg = function (a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; };
    var out = { date: null, mileage: null, history: false };
    if (c.km && mileage) {
      if (kmD.length) { out.mileage = mileage + Math.round(avg(kmD) / 500) * 500; out.history = true; }
      else out.mileage = mileage + c.km;
    }
    if (c.months) {
      if (dayD.length && cat !== 'tires') { out.date = A.addDays(date, Math.round(avg(dayD))); out.history = true; }
      else out.date = A.addMonths(date, c.months);
    }
    return out;
  };

  // ---------- Стан нагадувань ----------
  /* status: 0 — добре (зелений), 1 — скоро (жовтий), 2 — прострочено (червоний) */
  A.STATUS = [{ t: 'Все гаразд', c: 'ok' }, { t: 'Скоро', c: 'soon' }, { t: 'Прострочено', c: 'over' }];
  A.evaluate = function (r, car) {
    var st = 0, daysLeft = null, kmLeft = null, urg = Infinity, est = null, today = A.today();
    if (r.dueDate) {
      daysLeft = A.daysBetween(today, r.dueDate);
      urg = Math.min(urg, daysLeft);
      if (daysLeft < 0) st = 2; else if (daysLeft <= (r.daysBefore || 0)) st = Math.max(st, 1);
    }
    if (r.dueMileage) {
      kmLeft = r.dueMileage - car.mileage;
      urg = Math.min(urg, kmLeft / (A.dailyKm(car) || A.FALLBACK_DAILY));
      est = A.estimateDate(r.dueMileage, car);
      if (kmLeft <= 0) st = 2; else if (kmLeft <= (r.kmBefore || 0)) st = Math.max(st, 1);
    }
    return { r: r, status: st, daysLeft: daysLeft, kmLeft: kmLeft, urgency: urg, est: est, progress: A.progress(r, car) };
  };
  A.progress = function (r, car) {
    if (!r.category) return null;
    var last = A.lastRecord(r.category, car);
    if (!last) return null;
    var v = [];
    if (r.dueMileage && r.dueMileage > last.mileage) v.push((car.mileage - last.mileage) / (r.dueMileage - last.mileage));
    if (r.dueDate && r.dueDate > last.date) v.push(A.daysBetween(last.date, A.today()) / A.daysBetween(last.date, r.dueDate));
    return v.length ? Math.max(0, Math.max.apply(null, v)) : null;
  };
  A.dueItems = function (car) {
    if (!car) return [];
    return A.ofCar('reminders', car)
      .filter(function (r) { return r.enabled !== false && !r.done && (r.dueDate || r.dueMileage); })
      .map(function (r) { return A.evaluate(r, car); })
      .sort(function (a, b) { return b.status - a.status || a.urgency - b.urgency; });
  };
  A.health = function (car) { return A.dueItems(car).reduce(function (m, i) { return Math.max(m, i.status); }, 0); };
  A.nextService = function (car) { return A.dueItems(car).find(function (i) { return i.r.type === 'maintenance'; }) || null; };
  A.remainingText = function (i) {
    var p = [];
    if (i.kmLeft != null) p.push(i.kmLeft <= 0 ? 'пробіг перевищено на ' + A.dist(-i.kmLeft) : 'через ' + A.dist(i.kmLeft));
    if (i.daysLeft != null) p.push(i.daysLeft < 0 ? 'прострочено на ' + A.fmtDays(-i.daysLeft) : i.daysLeft === 0 ? 'сьогодні' : 'через ' + A.fmtDays(i.daysLeft));
    return p.join(' · ');
  };

  // ---------- Автонагадування ----------
  function upsertAuto(car, key, fields) {
    var r = A.state.reminders.find(function (x) { return x.autoKey === key; });
    if (r) {
      var changed = r.dueDate !== fields.dueDate || r.dueMileage !== fields.dueMileage;
      Object.assign(r, fields);
      if (changed) r.done = false;
      return r;
    }
    r = Object.assign({ id: A.uid(), carId: car.id, autoKey: key, enabled: true, done: false, daysBefore: S().daysBefore, kmBefore: S().kmBefore, repeatMonths: 0, repeatKm: 0, note: '', createdAt: A.today(), demo: !!car.demo }, fields);
    A.state.reminders.push(r);
    return r;
  }
  A.syncCar = function (car) {
    if (!car) return;
    var valid = {};
    // ТО: остання запис кожної категорії з наступною датою/пробігом
    var latest = {};
    A.ofCar('maintenance', car).forEach(function (m) {
      var cur = latest[m.category];
      if (!cur || m.date > cur.date || (m.date === cur.date && m.mileage > cur.mileage)) latest[m.category] = m;
    });
    Object.keys(latest).forEach(function (cat) {
      var m = latest[cat];
      if (!m.nextDate && !m.nextMileage) return;
      var key = 'maint:' + car.id + ':' + (cat === 'other' ? 'other:' + m.id : cat);
      valid[key] = true;
      upsertAuto(car, key, { title: cat === 'other' ? m.title : A.svc(cat).title, type: 'maintenance', category: cat, dueDate: m.nextDate || null, dueMileage: m.nextMileage || null, demo: !!m.demo });
    });
    // Документи з датою закінчення
    A.ofCar('documents', car).forEach(function (d) {
      if (!d.remind || !d.expiry) return;
      var key = 'doc:' + d.id;
      valid[key] = true;
      var t = d.type === 'insurance' ? 'Закінчення страховки' : d.type === 'inspection' ? 'Закінчення техогляду' : d.type === 'warranty' ? 'Закінчення гарантії' : 'Закінчення: ' + d.title;
      upsertAuto(car, key, { title: t, type: A.dtype(d.type).reminder, category: null, dueDate: d.expiry, dueMileage: null, daysBefore: 14, note: d.title, demo: !!d.demo });
    });
    // Сезонна заміна шин
    if (S().seasonal) {
      ['winter', 'summer'].forEach(function (s) {
        var md = S()[s], today = A.today(), y = new Date().getFullYear(), due = y + '-' + md;
        if (due < today) due = (y + 1) + '-' + md;
        var key = 'season:' + car.id + ':' + s;
        valid[key] = true;
        var ex = A.state.reminders.find(function (x) { return x.autoKey === key; });
        if (ex && ex.done && ex.dueDate === due) return;
        upsertAuto(car, key, { title: s === 'winter' ? 'Встановити зимові шини' : 'Встановити літні шини', type: 'tires', category: null, dueDate: due, dueMileage: null, daysBefore: 14 });
      });
    }
    A.state.reminders = A.state.reminders.filter(function (r) { return r.carId !== car.id || !r.autoKey || valid[r.autoKey]; });
  };
  A.syncAll = function () { A.state.cars.forEach(A.syncCar); };

  /* Позначити виконаним: повторюване — переноситься на наступний цикл. */
  A.completeReminder = function (r, car) {
    if (!r.autoKey && (r.repeatMonths || r.repeatKm)) {
      if (r.repeatMonths && r.dueDate) r.dueDate = A.addMonths(A.today() > r.dueDate ? A.today() : r.dueDate, r.repeatMonths);
      if (r.repeatKm && r.dueMileage) r.dueMileage = Math.max(r.dueMileage, car.mileage) + r.repeatKm;
      r.done = false;
      return 'перенесено';
    }
    r.done = true;
    return 'виконано';
  };

  // ---------- Пробіг авто ----------
  A.bumpMileage = function (car, km, date) {
    date = date || A.today();
    if (km > car.mileage) {
      car.history = car.history || [];
      car.history.push({ date: car.mileageDate, km: car.mileage });
      if (car.history.length > 60) car.history.shift();
      car.mileage = km;
      car.mileageDate = date > car.mileageDate ? date : car.mileageDate;
    }
  };

  // ---------- Аналітика витрат ----------
  A.inPeriod = function (date, period, ref) {
    ref = ref || A.today();
    if (period === 'month') return date.slice(0, 7) === ref.slice(0, 7);
    if (period === 'year') return date.slice(0, 4) === ref.slice(0, 4);
    return true;
  };
  A.sum = function (list) { return list.reduce(function (s, e) { return s + (+e.amount || 0); }, 0); };
  A.byCategory = function (list) {
    var m = {};
    list.forEach(function (e) { m[e.category] = (m[e.category] || 0) + (+e.amount || 0); });
    return A.EXPENSE.filter(function (c) { return m[c.id]; }).map(function (c) { return { cat: c, total: m[c.id] }; }).sort(function (a, b) { return b.total - a.total; });
  };
  A.monthly = function (list, months, ref) {
    var d = A.parse(ref || A.today()), out = [];
    for (var i = months - 1; i >= 0; i--) {
      var x = new Date(d.getFullYear(), d.getMonth() - i, 1, 12), ym = x.getFullYear() + '-' + pad(x.getMonth() + 1);
      out.push({ key: ym, label: MONTHS_S[x.getMonth()], total: A.sum(list.filter(function (e) { return e.date.slice(0, 7) === ym; })) });
    }
    return out;
  };
  A.yearly = function (list) {
    var m = {};
    list.forEach(function (e) { var y = e.date.slice(0, 4); m[y] = (m[y] || 0) + (+e.amount || 0); });
    return Object.keys(m).sort().map(function (y) { return { key: y, label: y, total: m[y] }; });
  };
  /* Пробіг у межах періоду — за відомими точками (ТО, витрати, оновлення пробігу). */
  A.kmInPeriod = function (car, period) {
    var pts = A.ofCar('maintenance', car).map(function (m) { return { d: m.date, km: m.mileage }; });
    A.ofCar('expenses', car).forEach(function (e) { if (e.mileage) pts.push({ d: e.date, km: e.mileage }); });
    (car.history || []).forEach(function (h) { pts.push({ d: h.date, km: h.km }); });
    if (car.purchaseMileage != null) pts.push({ d: car.purchaseDate || car.createdAt, km: car.purchaseMileage });
    pts.push({ d: car.mileageDate, km: car.mileage });
    var inP = pts.filter(function (p) { return p.d && A.inPeriod(p.d, period); });
    if (inP.length < 2) return 0;
    var min = Math.min.apply(null, inP.map(function (p) { return p.km; })), max = Math.max.apply(null, inP.map(function (p) { return p.km; }));
    return Math.max(0, max - min);
  };
  /* Середня витрата пального л/100 км: між сусідніми заправками з пробігом. */
  A.consumption = function (car) {
    var f = A.ofCar('expenses', car).filter(function (e) { return e.category === 'fuel' && e.mileage && e.liters; })
      .sort(function (a, b) { return a.mileage - b.mileage; });
    if (f.length < 2) return null;
    var liters = 0;
    for (var i = 1; i < f.length; i++) liters += +f[i].liters;
    var km = f[f.length - 1].mileage - f[0].mileage;
    if (km < 100) return null;
    return liters / km * 100;
  };

  // ---------- Запис ТО → витрата ----------
  A.syncMaintenanceExpense = function (m) {
    var total = (+m.labor || 0) + (+m.parts || 0);
    var e = A.state.expenses.find(function (x) { return x.maintenanceId === m.id; });
    if (!m.toExpense || total <= 0) { if (e) A.remove('expenses', e.id); return; }
    var fields = { carId: m.carId, category: m.category === 'tires' ? 'tires' : 'maintenance', amount: total, date: m.date, mileage: m.mileage, note: m.title, maintenanceId: m.id, demo: !!m.demo };
    if (e) Object.assign(e, fields); else A.state.expenses.push(Object.assign({ id: A.uid(), liters: null }, fields));
  };
})();
