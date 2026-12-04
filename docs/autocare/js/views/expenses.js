/* Витрати: статистика за місяць / рік / весь час, графіки, вартість км, витрата пального, історія з фільтрами. */
'use strict';
A.V = A.V || {};

A.V.exp = {
  render: function () {
    var car = A.car();
    if (!car) return A.V.home.render();
    var u = A.ui, period = u.estat;
    var all = A.ofCar('expenses', car), inP = all.filter(function (e) { return A.inPeriod(e.date, period); });
    var total = A.sum(inP), cats = A.byCategory(inP), km = A.kmInPeriod(car, period);
    var perKm = km > 0 ? total / A.toDist(km) : null, cons = A.consumption(car);
    var pTitle = period === 'month' ? A.MONTHS_N[new Date().getMonth()] + ' ' + new Date().getFullYear() : period === 'year' ? String(new Date().getFullYear()) : 'Весь час';

    var h = A.carHeader('Витрати');
    h += A.f.seg('estat', period, [['month', 'Місяць'], ['year', 'Рік'], ['all', 'Весь час']]);
    h += '<section class="card"><small class="muted">' + pTitle + '</small><b class="big-num">' + A.money(total) + '</b>' +
      '<div class="stat-grid">' +
      '<div class="stat"><b>' + inP.length + '</b><span>' + A.plural(inP.length, 'витрата', 'витрати', 'витрат') + '</span></div>' +
      '<div class="stat"><b>' + (perKm != null ? A.num(perKm, 2) + '<small> ' + A.cur() + '</small>' : '—') + '</b><span>за 1 ' + A.distUnit().replace('миль', 'милю') + '</span></div>' +
      '<div class="stat"><b>' + (km ? A.num(Math.round(A.toDist(km))) : '—') + '</b><span>' + A.distUnit() + ' проїхано</span></div>' +
      '<div class="stat"><b>' + (cons ? A.num(A.volUnit() === 'л' && A.distUnit() === 'км' ? cons : A.toVol(cons) / A.toDist(100) * 100, 1) : '—') + '</b><span>' + A.volUnit() + '/100 ' + A.distUnit() + '</span></div>' +
      '</div></section>';

    if (cats.length) {
      h += '<section class="card"><div class="card-h"><b>За категоріями</b></div><div class="donut-row">' +
        A.donut(cats.map(function (c) { return { color: c.cat.color, total: c.total }; }), A.num(total >= 1e5 ? total / 1000 : total) + (total >= 1e5 ? 'т' : ''), A.cur()) +
        '<div class="cat-list">' + cats.map(function (c) {
          return '<button type="button" class="cl-row" data-ecat-pick="' + c.cat.id + '"><i style="background:' + c.cat.color + '"></i><span class="grow">' + c.cat.icon + ' ' + c.cat.title + '</span><b>' + A.money(c.total) + '</b><small>' + Math.round(c.total / total * 100) + '%</small></button>';
        }).join('') + '</div></div></section>';
    }

    var series = period === 'all' ? A.yearly(all) : A.monthly(all, 12);
    var hl = period === 'all' ? null : A.today().slice(0, 7);
    if (series.some(function (s) { return s.total > 0; })) {
      h += '<section class="card"><div class="card-h"><b>' + (period === 'all' ? 'По роках' : 'Останні 12 місяців') + '</b><small class="muted">в середньому ' +
        A.money(A.sum(series.map(function (s) { return { amount: s.total }; })) / series.length) + (period === 'all' ? '/рік' : '/міс') + '</small></div>' + A.bars(series, hl) + '</section>';
    }

    // Вартість володіння
    var since = car.purchaseDate || car.createdAt, ownDays = Math.max(1, A.daysBetween(since, A.today()));
    var allSum = A.sum(all), ownKm = car.purchaseMileage != null ? car.mileage - car.purchaseMileage : A.kmInPeriod(car, 'all');
    h += '<section class="card"><div class="card-h"><b>Вартість володіння</b><small class="muted">з ' + A.fmtDate(since, true) + '</small></div><div class="kv">' +
      '<div><span>Усі витрати</span><b>' + A.money(allSum) + '</b></div>' +
      (car.purchasePrice ? '<div><span>Разом із купівлею</span><b>' + A.money(allSum + car.purchasePrice) + '</b></div>' : '') +
      '<div><span>У середньому за місяць</span><b>' + A.money(allSum / ownDays * 30.44) + '</b></div>' +
      '<div><span>У середньому за день</span><b>' + A.money(allSum / ownDays, 1) + '</b></div>' +
      (ownKm > 0 ? '<div><span>Вартість 1 ' + A.distUnit().replace('миль', 'милі') + '</span><b>' + A.money(allSum / A.toDist(ownKm), 2) + '</b></div>' : '') +
      '</div></section>';

    // Історія
    var q = u.eq.toLowerCase();
    var hist = all.filter(function (e) {
      if (u.ecat && e.category !== u.ecat) return false;
      if (u.eperiod !== 'all' && !A.inPeriod(e.date, u.eperiod)) return false;
      if (q) return [e.note, A.exc(e.category).title, String(e.amount)].join(' ').toLowerCase().indexOf(q) >= 0;
      return true;
    }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    h += '<div class="sec"><b>Історія</b><small class="muted">' + hist.length + ' · ' + A.money(A.sum(hist)) + '</small></div>';
    h += '<div class="search">' + A.icon('search') + '<input type="search" id="eq" placeholder="Пошук у нотатках" value="' + A.esc(u.eq) + '"></div>';
    h += '<div class="chips"><button type="button" class="chip ' + (!u.ecat ? 'on' : '') + '" data-ecat="">Усі</button>' + A.EXPENSE.map(function (c) {
      return '<button type="button" class="chip ' + (u.ecat === c.id ? 'on' : '') + '" data-ecat="' + c.id + '">' + c.icon + ' ' + c.title + '</button>';
    }).join('') + '</div>';
    h += '<div class="chips sm">' + [['month', 'Цей місяць'], ['year', 'Цей рік'], ['all', 'Усі']].map(function (p) {
      return '<button type="button" class="chip ' + (u.eperiod === p[0] ? 'on' : '') + '" data-eperiod="' + p[0] + '">' + p[1] + '</button>';
    }).join('') + '</div>';
    if (!hist.length) {
      h += all.length ? A.empty('🔍', 'Нічого не знайдено', 'Змініть фільтр або період.') : A.empty('💳', 'Витрат ще немає', 'Записуйте заправки, мийки, страховку — AutoCare порахує, скільки коштує ваш автомобіль.', '<button type="button" class="btn primary" data-act="add-exp">' + A.icon('plus') + 'Додати витрату</button>');
    } else {
      var groups = {};
      hist.forEach(function (e) { var k = e.date.slice(0, 7); (groups[k] = groups[k] || []).push(e); });
      Object.keys(groups).forEach(function (k) {
        h += '<div class="grp-h"><span>' + A.monthTitle(k) + '</span><span>' + A.money(A.sum(groups[k])) + '</span></div><div class="list">' + groups[k].map(A.expRow).join('') + '</div>';
      });
    }
    h += '<button type="button" class="fab" data-act="add-exp" aria-label="Додати витрату">' + A.icon('plus') + '</button>';
    return h;
  },
  bind: function (root) {
    A.bindSeg(root, function (n, v) { A.ui.estat = v; A.refresh(); });
    var inp = root.querySelector('#eq');
    if (inp) inp.addEventListener('input', function () {
      A.ui.eq = inp.value; var pos = inp.selectionStart; A.refresh();
      var n = document.getElementById('eq'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {}
    });
    root.querySelectorAll('[data-ecat]').forEach(function (b) { b.onclick = function () { A.ui.ecat = b.dataset.ecat; A.refresh(); }; });
    root.querySelectorAll('[data-ecat-pick]').forEach(function (b) { b.onclick = function () { A.ui.ecat = b.dataset.ecatPick; A.ui.eperiod = A.ui.estat; A.refresh(); var s = document.getElementById('eq'); if (s) s.scrollIntoView({ block: 'center', behavior: 'smooth' }); }; });
    root.querySelectorAll('[data-eperiod]').forEach(function (b) { b.onclick = function () { A.ui.eperiod = b.dataset.eperiod; A.refresh(); }; });
  }
};

A.expRow = function (e) {
  var c = A.exc(e.category);
  var sub = [A.fmtDate(e.date)];
  if (e.liters) sub.push(A.num(A.toVol(e.liters), 1) + ' ' + A.volUnit());
  if (e.mileage) sub.push(A.dist(e.mileage));
  return '<button type="button" class="row-item" data-act="edit-exp" data-id="' + e.id + '">' + A.badge(c.icon, c.color) +
    '<div class="grow"><b>' + A.esc(e.note || c.title) + '</b><small class="muted">' + (e.note ? c.title + ' · ' : '') + sub.join(' · ') + (e.maintenanceId ? ' · з журналу ТО' : '') + '</small></div><span class="amt">' + A.money(e.amount, 2) + '</span></button>';
};

A.forms = A.forms || {};
A.forms.expense = function (e, presetCat) {
  var car = A.car(), isNew = !e;
  if (e && e.maintenanceId) {
    return A.actions('Витрату створено із запису ТО', [
      { label: 'Відкрити запис ТО', fn: function () { A.go('maint/' + e.maintenanceId); } },
      { label: 'Видалити витрату', danger: true, fn: function () { var m = A.find('maintenance', e.maintenanceId); if (m) m.toExpense = false; A.remove('expenses', e.id); A.commit(car); A.toast('Витрату видалено'); } }
    ]);
  }
  e = e || { category: presetCat || 'fuel', amount: null, date: A.today(), mileage: null, liters: null, note: '' };
  var cat = e.category;
  var body = '<form class="form" onsubmit="return false">' +
    '<div class="cat-grid">' + A.EXPENSE.map(function (c) { return '<button type="button" class="cat ' + (c.id === cat ? 'on' : '') + '" data-cat="' + c.id + '" style="--c:' + c.color + '"><span>' + c.icon + '</span>' + c.title + '</button>'; }).join('') + '</div>' +
    '<div class="group"><label class="fld big"><span>Сума</span><div class="unit-in"><input name="amount" type="number" inputmode="decimal" step="any" min="0" value="' + (e.amount == null ? '' : e.amount) + '" placeholder="0"><i>' + A.cur() + '</i></div></label>' +
    '<div class="two">' + A.f.date('date', 'Дата', e.date) + A.f.num('mileage', 'Пробіг (необов\'язково)', A.inDist(e.mileage), A.distUnit(), 'placeholder="' + A.inDist(car.mileage) + '"') + '</div>' +
    '<div class="fuel-only"' + (cat === 'fuel' ? '' : ' hidden') + '><div class="two">' + A.f.num('liters', 'Об\'єм', e.liters == null ? null : +A.toVol(e.liters).toFixed(2), A.volUnit()) +
    '<label class="fld"><span>Ціна за ' + A.volUnit() + '</span><div class="unit-in"><input name="price" type="number" inputmode="decimal" step="any" min="0" value="' + (e.liters && e.amount ? +(e.amount / A.toVol(e.liters)).toFixed(2) : '') + '"><i>' + A.cur() + '</i></div></label></div>' +
    '<small class="muted">Для розрахунку витрати пального вказуйте пробіг і заправляйтеся до повного бака.</small></div>' +
    A.f.text('note', 'Нотатка', e.note, 'Напр. «WOG, А-95»') + '</div></form>';
  A.sheet({
    title: isNew ? 'Нова витрата' : 'Редагування витрати', save: 'Зберегти', body: body, full: true,
    onOpen: function (s) {
      var el = s.el;
      el.querySelectorAll('.cat').forEach(function (b) {
        b.onclick = function () {
          cat = b.dataset.cat;
          el.querySelectorAll('.cat').forEach(function (x) { x.classList.toggle('on', x === b); });
          el.querySelector('.fuel-only').hidden = cat !== 'fuel';
        };
      });
      var amt = el.querySelector('[name=amount]'), lit = el.querySelector('[name=liters]'), pr = el.querySelector('[name=price]');
      function fromParts() { if (lit.value && pr.value) amt.value = +(lit.value * pr.value).toFixed(2); }
      function fromAmount() { if (amt.value && pr.value && !lit.dataset.touched) lit.value = +(amt.value / pr.value).toFixed(2); }
      lit.addEventListener('input', function () { lit.dataset.touched = 1; fromParts(); });
      pr.addEventListener('input', function () { if (lit.value) fromParts(); else fromAmount(); });
      amt.addEventListener('input', fromAmount);
      if (isNew) setTimeout(function () { amt.focus(); }, 300);
    },
    onSave: function (s) {
      var d = A.formData(s.el);
      if (!d.amount || d.amount <= 0) return A.invalid(s.el, 'amount', 'Вкажіть суму');
      if (!d.date) return A.invalid(s.el, 'date', 'Вкажіть дату');
      var rec = isNew ? { id: A.uid(), carId: car.id } : e;
      Object.assign(rec, { category: cat, amount: d.amount, date: d.date, mileage: A.fromDist(d.mileage), liters: cat === 'fuel' ? A.fromVol(d.liters) : null, note: d.note });
      if (isNew) A.state.expenses.push(rec);
      if (rec.mileage) A.bumpMileage(car, rec.mileage, rec.date);
      A.commit(car);
      A.toast(isNew ? 'Витрату додано' : 'Збережено');
    },
    onClose: null
  });
  if (!isNew) {
    var head = document.querySelector('.sheet-wrap:last-child .sheet-body');
    head.insertAdjacentHTML('beforeend', '<button type="button" class="btn ghost danger-text wide" id="del-exp">' + A.icon('trash') + 'Видалити витрату</button>');
    head.querySelector('#del-exp').onclick = function () {
      A.confirm('Видалити витрату?', '', 'Видалити', true).then(function (ok) {
        if (!ok) return;
        A.remove('expenses', e.id);
        A.closeTopSheet();
        A.commit(car);
        A.toast('Витрату видалено');
      });
    };
  }
};
