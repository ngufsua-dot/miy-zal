/* Автомобіль: характеристики, пробіг, документи, кілька авто. */
'use strict';
A.V = A.V || {};

A.V.car = {
  render: function () {
    var car = A.car();
    if (!car) return A.V.home.render();
    var health = A.health(car), docs = A.ofCar('documents', car);
    var h = A.carHeader('Автомобіль');
    h += '<section class="card car-big">' + A.carVisual(car, 'lg') + '<div class="cb-body"><h2>' + A.esc(A.carName(car)) + '</h2><span class="muted">' + car.year + (car.plate ? ' · ' + A.esc(car.plate) : '') + '</span>' +
      '<span class="pill ' + A.STATUS[health].c + '">' + A.statusDot(health) + A.STATUS[health].t + '</span></div></section>';
    h += '<section class="card tap" data-act="mileage"><div class="row between"><div><small class="muted">Пробіг</small><b class="big-num">' + A.dist(car.mileage) + '</b><small class="muted">оновлено ' + A.fmtDate(car.mileageDate, true) +
      (A.dailyKm(car) ? ' · ≈ ' + A.num(A.toDist(A.dailyKm(car) * 30.44)) + ' ' + A.distUnit() + '/міс' : '') + '</small></div><span class="btn sm">' + A.icon('gauge') + 'Оновити</span></div></section>';
    h += '<section class="card kv"><div class="card-h"><b>Характеристики</b><button type="button" class="link" data-act="edit-car">Змінити</button></div>' +
      '<div><span>Марка й модель</span><b>' + A.esc(A.carName(car)) + '</b></div>' +
      '<div><span>Рік випуску</span><b>' + car.year + '</b></div>' +
      (car.vin ? '<div><span>VIN</span><b class="mono">' + A.esc(car.vin) + '</b></div>' : '') +
      (car.plate ? '<div><span>Держномер</span><b>' + A.esc(car.plate) + '</b></div>' : '') +
      '<div><span>Двигун</span><b>' + A.pairTitle(A.ENGINE, car.engine) + (car.engineVolume ? ' · ' + A.num(car.engineVolume, 1) + ' л' : '') + '</b></div>' +
      '<div><span>Пальне</span><b>' + A.pairTitle(A.FUEL, car.fuel) + '</b></div>' +
      '<div><span>Коробка передач</span><b>' + A.pairTitle(A.GEARBOX, car.gearbox) + '</b></div>' +
      (car.purchaseDate ? '<div><span>Дата купівлі</span><b>' + A.fmtDate(car.purchaseDate, true) + '</b></div>' : '') +
      (car.purchasePrice ? '<div><span>Ціна купівлі</span><b>' + A.money(car.purchasePrice) + '</b></div>' : '') +
      (car.purchaseMileage != null ? '<div><span>Пробіг при купівлі</span><b>' + A.dist(car.purchaseMileage) + '</b></div>' : '') +
      '</section>';

    // Документи
    var soon = docs.filter(function (d) { return d.expiry && A.daysBetween(A.today(), d.expiry) <= 30; }).length;
    h += '<section class="card tap" data-go="docs"><div class="row gap">' + A.badge('📄', '#0a84ff') + '<div class="grow"><b>Документи</b><small class="muted">' + docs.length + ' ' + A.plural(docs.length, 'документ', 'документи', 'документів') +
      (soon ? ' · <span class="warn-text">' + soon + ' закінчується</span>' : '') + '</small></div>' + A.icon('chev', 'mut') + '</div></section>';
    h += '<section class="card tap" data-go="reminders"><div class="row gap">' + A.badge('🔔', '#ff9f0a') + '<div class="grow"><b>Нагадування</b><small class="muted">' + A.dueItems(car).length + ' активних</small></div>' + A.icon('chev', 'mut') + '</div></section>';

    // Усі автомобілі
    h += '<div class="sec"><b>Мої автомобілі</b><button type="button" class="link" data-act="add-car">+ Додати</button></div><div class="list">' + A.state.cars.map(function (c) {
      var hs = A.health(c);
      return '<button type="button" class="row-item" data-act="pick-car" data-id="' + c.id + '">' + A.carVisual(c, 'sm') + '<div class="grow"><b>' + A.esc(A.carName(c)) + '</b><small class="muted">' + c.year + ' · ' + A.dist(c.mileage) + '</small></div>' +
        (c.id === car.id ? '<span class="pill acc">Обрано</span>' : A.statusDot(hs)) + '</button>';
    }).join('') + '</div>';
    return h;
  },
  bind: function (root) { A.loadThumbs(root); }
};

A.forms = A.forms || {};
A.forms.car = function (car) {
  var isNew = !car;
  car = car || { brand: '', model: '', year: new Date().getFullYear(), vin: '', plate: '', engine: 'combustion', engineVolume: null, fuel: 'a95', gearbox: 'manual', mileage: null, purchaseDate: '', purchasePrice: null, purchaseMileage: null, photoId: null };
  var years = []; for (var y = new Date().getFullYear() + 1; y >= 1960; y--) years.push([y, y]);
  var photo = car.photoId;
  var body = '<form class="form" onsubmit="return false">' +
    '<label class="photo-pick">' + A.carVisual(car, 'lg') + '<span class="btn sm">' + A.icon('camera') + (car.photoId ? 'Змінити фото' : 'Додати фото') + '</span><input type="file" accept="image/*" hidden></label>' +
    '<div class="group"><div class="two">' + A.f.text('brand', 'Марка', car.brand, 'Toyota', 'autocapitalize="words"') + A.f.text('model', 'Модель', car.model, 'Camry', 'autocapitalize="words"') + '</div>' +
    '<div class="two">' + A.f.select('year', 'Рік', car.year, years) + A.f.num('mileage', 'Пробіг', A.inDist(car.mileage), A.distUnit()) + '</div>' +
    '<div class="two">' + A.f.text('plate', 'Держномер', car.plate, 'AA 1234 BX', 'autocapitalize="characters"') + A.f.text('vin', 'VIN', car.vin, '17 символів', 'autocapitalize="characters" maxlength="17"') + '</div></div>' +
    '<div class="group"><div class="two">' + A.f.select('engine', 'Тип двигуна', car.engine, A.ENGINE) + A.f.num('engineVolume', 'Об\'єм', car.engineVolume, 'л') + '</div>' +
    '<div class="two">' + A.f.select('fuel', 'Пальне', car.fuel, A.FUEL) + A.f.select('gearbox', 'Коробка', car.gearbox, A.GEARBOX) + '</div></div>' +
    '<div class="group"><div class="card-h"><b>Купівля</b><small class="muted">необов\'язково, для вартості володіння</small></div><div class="two">' + A.f.date('purchaseDate', 'Дата', car.purchaseDate) + A.f.num('purchasePrice', 'Ціна', car.purchasePrice, A.cur()) + '</div>' +
    A.f.num('purchaseMileage', 'Пробіг при купівлі', A.inDist(car.purchaseMileage), A.distUnit()) + '</div>' +
    (isNew ? '' : '<button type="button" class="btn ghost danger-text wide" id="del-car">' + A.icon('trash') + 'Видалити автомобіль</button>') + '</form>';
  A.sheet({
    title: isNew ? 'Новий автомобіль' : 'Автомобіль', save: 'Зберегти', full: true, body: body,
    onOpen: function (s) {
      A.loadThumbs(s.el);
      var inp = s.el.querySelector('.photo-pick input');
      inp.addEventListener('change', function () {
        if (!inp.files[0]) return;
        A.addFiles([inp.files[0]]).then(function (f) {
          photo = f[0].id;
          s.el.querySelector('.photo-pick .car-vis').innerHTML = '<img alt="" data-img="' + photo + '">';
          A.loadThumbs(s.el);
        });
      });
      var del = s.el.querySelector('#del-car');
      if (del) del.onclick = function () {
        A.confirm('Видалити ' + A.carName(car) + '?', 'Разом з усіма записами ТО, витратами, нагадуваннями й документами. Це не можна скасувати.', 'Видалити', true).then(function (ok) {
          if (!ok) return;
          A.deleteCar(car.id);
          s.close();
          A.toast('Автомобіль видалено');
        });
      };
    },
    onSave: function (s) {
      var d = A.formData(s.el);
      if (!d.brand) return A.invalid(s.el, 'brand', 'Вкажіть марку');
      if (!d.model) return A.invalid(s.el, 'model', 'Вкажіть модель');
      if (d.mileage == null) return A.invalid(s.el, 'mileage', 'Вкажіть поточний пробіг');
      var km = A.fromDist(d.mileage);
      var rec = isNew ? { id: A.uid(), createdAt: A.today(), mileageDate: A.today(), history: [] } : car;
      if (!isNew && km !== car.mileage) {
        if (km > car.mileage) A.bumpMileage(car, km); else { car.mileage = km; car.mileageDate = A.today(); }
      }
      Object.assign(rec, { brand: d.brand, model: d.model, year: +d.year, vin: d.vin.toUpperCase(), plate: d.plate.toUpperCase(), engine: d.engine, engineVolume: d.engineVolume, fuel: d.fuel, gearbox: d.gearbox,
        purchaseDate: d.purchaseDate || null, purchasePrice: d.purchasePrice, purchaseMileage: A.fromDist(d.purchaseMileage), photoId: photo });
      if (isNew) { rec.mileage = km; A.state.cars.push(rec); A.state.settings.carId = rec.id; }
      A.commit(rec);
      A.gcFiles();
      A.toast(isNew ? 'Автомобіль додано' : 'Збережено');
    }
  });
};

A.deleteCar = function (id) {
  ['maintenance', 'expenses', 'reminders', 'documents'].forEach(function (k) { A.state[k] = A.state[k].filter(function (x) { return x.carId !== id; }); });
  A.remove('cars', id);
  if (A.state.settings.carId === id) A.state.settings.carId = A.state.cars[0] ? A.state.cars[0].id : '';
  A.commit(null);
  A.gcFiles();
};

A.forms.mileage = function () {
  var car = A.car();
  var body = '<form class="form" onsubmit="return false"><div class="group"><label class="fld big"><span>Новий пробіг</span><div class="unit-in"><input name="km" type="number" inputmode="numeric" min="0" value="' + A.inDist(car.mileage) + '"><i>' + A.distUnit() + '</i></div></label>' +
    A.f.date('date', 'Дата', A.today()) + '<small class="muted">Зараз: ' + A.dist(car.mileage) + ', оновлено ' + A.fmtDate(car.mileageDate, true) + '. Від пробігу залежить стан ТО й нагадування.</small></div></form>';
  A.sheet({
    title: 'Пробіг', save: 'Зберегти', body: body,
    onOpen: function (s) { var i = s.el.querySelector('[name=km]'); setTimeout(function () { i.focus(); i.select(); }, 300); },
    onSave: function (s) {
      var d = A.formData(s.el), km = A.fromDist(d.km);
      if (km == null) return A.invalid(s.el, 'km', 'Вкажіть пробіг');
      if (km < car.mileage) {
        A.confirm('Пробіг менший за попередній', 'Було ' + A.dist(car.mileage) + '. Виправити на ' + A.dist(km) + '?', 'Виправити').then(function (ok) {
          if (!ok) return;
          car.mileage = km; car.mileageDate = d.date || A.today();
          s.close(); A.commit(car); A.toast('Пробіг виправлено');
        });
        return false;
      }
      A.bumpMileage(car, km, d.date || A.today());
      A.commit(car);
      var it = A.dueItems(car).filter(function (i) { return i.status > 0 && i.kmLeft != null; });
      A.toast(it.length ? 'Збережено. Увага: ' + it[0].r.title + ' — ' + A.remainingText(it[0]) : 'Пробіг оновлено');
    }
  });
};

A.switchCar = function () {
  if (A.state.cars.length < 2) return A.go('car');
  A.actions('Оберіть автомобіль', A.state.cars.map(function (c) {
    return { label: (c.id === A.car().id ? '✓ ' : '') + A.carName(c) + ' · ' + A.STATUS[A.health(c)].t, fn: function () { A.state.settings.carId = c.id; A.save(); A.refresh(); } };
  }).concat([{ label: '+ Додати автомобіль', fn: function () { A.forms.car(); } }]));
};

// ---------- Документи ----------
A.V.docs = {
  render: function () {
    var car = A.car();
    var docs = A.ofCar('documents', car).sort(function (a, b) { return (a.expiry || '9') < (b.expiry || '9') ? -1 : 1; });
    var h = '<header class="top"><button type="button" class="icon-btn" data-back aria-label="Назад">' + A.icon('back') + '</button><div class="grow"><small class="eyebrow">' + A.esc(A.carName(car)) + '</small><h1>Документи</h1></div></header>';
    if (!docs.length) return h + A.empty('📄', 'Документів ще немає', 'Зберігайте фото техпаспорта, страховки, чеків і гарантій. Для документів із терміном дії AutoCare нагадає про закінчення.',
      '<button type="button" class="btn primary" data-act="add-doc">' + A.icon('plus') + 'Додати документ</button>');
    A.DOCUMENT.forEach(function (t) {
      var list = docs.filter(function (d) { return d.type === t.id; });
      if (!list.length) return;
      h += '<div class="grp-h">' + t.title + '</div><div class="list">' + list.map(function (d) {
        var left = d.expiry ? A.daysBetween(A.today(), d.expiry) : null;
        var st = left == null ? '' : left < 0 ? '<small class="danger-text">прострочено ' + A.fmtDate(d.expiry, true) + '</small>' : left <= 30 ? '<small class="warn-text">діє до ' + A.fmtDate(d.expiry, true) + ' · ' + A.fmtDays(left) + '</small>' : '<small class="muted">діє до ' + A.fmtDate(d.expiry, true) + '</small>';
        return '<button type="button" class="row-item" data-go="doc/' + d.id + '">' + A.badge(t.icon, '#0a84ff') + '<div class="grow"><b>' + A.esc(d.title) + '</b>' + (st || '<small class="muted">' + (d.number ? '№ ' + A.esc(d.number) : 'без терміну') + '</small>') + '</div>' +
          ((d.files || []).length ? '<span class="cnt">' + A.icon('clip', 'sm') + d.files.length + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    });
    return h + '<button type="button" class="fab" data-act="add-doc" aria-label="Додати документ">' + A.icon('plus') + '</button>';
  },
  bind: function () {}
};

A.V.doc = {
  render: function (id) {
    var d = A.find('documents', id);
    if (!d) return '<header class="top"><button type="button" class="icon-btn" data-back>' + A.icon('back') + '</button><h1>Документ не знайдено</h1></header>';
    var t = A.dtype(d.type);
    var h = '<header class="top"><button type="button" class="icon-btn" data-back aria-label="Назад">' + A.icon('back') + '</button><div class="grow"></div><button type="button" class="btn sm" data-act="edit-doc" data-id="' + d.id + '">' + A.icon('edit') + 'Змінити</button></header>';
    h += '<section class="detail-head">' + A.badge(t.icon, '#0a84ff', 'lg') + '<h1>' + A.esc(d.title) + '</h1><span class="muted">' + t.title + '</span></section>';
    h += '<section class="card kv">' + (d.number ? '<div><span>Номер</span><b>' + A.esc(d.number) + '</b></div>' : '') +
      (d.issue ? '<div><span>Дата видачі</span><b>' + A.fmtDate(d.issue, true) + '</b></div>' : '') +
      (d.expiry ? '<div><span>Діє до</span><b>' + A.fmtDate(d.expiry, true) + '</b></div><div><span>Нагадування</span><b>' + (d.remind ? 'за 14 днів' : 'вимкнено') + '</b></div>' : '<div><span>Термін дії</span><b>безстроковий</b></div>') + '</section>';
    if (d.note) h += '<section class="card"><p class="pre">' + A.esc(d.note) + '</p></section>';
    h += '<section class="card"><div class="card-h"><b>Файли</b></div>' + ((d.files || []).length ? '<div class="thumbs ro">' + d.files.map(A.thumb).join('') + '</div>' : '<small class="muted">Немає вкладень</small>') + '</section>';
    h += '<button type="button" class="btn ghost danger-text wide" data-act="del-doc" data-id="' + d.id + '">' + A.icon('trash') + 'Видалити документ</button>';
    return h;
  },
  bind: function (root) {
    A.loadThumbs(root);
    root.querySelectorAll('.thumbs.ro .thumb').forEach(function (t) { t.onclick = function () { A.openFile(t.dataset.file); }; });
  }
};

A.forms.doc = function (d) {
  var car = A.car(), isNew = !d, getFiles;
  d = d || { type: 'insurance', title: '', number: '', issue: '', expiry: '', remind: true, note: '', files: [] };
  var body = '<form class="form" onsubmit="return false"><div class="group">' + A.f.select('type', 'Тип', d.type, A.DOCUMENT.map(function (t) { return [t.id, t.icon + ' ' + t.title]; })) +
    A.f.text('title', 'Назва', d.title, 'Напр. «ОСЦПВ ARX»') + A.f.text('number', 'Номер', d.number, '') +
    '<div class="two">' + A.f.date('issue', 'Дата видачі', d.issue) + A.f.date('expiry', 'Діє до', d.expiry) + '</div>' +
    A.f.toggle('remind', 'Нагадати про закінчення', d.remind, 'За 14 днів до дати') + '</div>' +
    '<div class="group">' + A.filesEditor(d.files || []) + A.f.area('note', 'Нотатка', d.note) + '</div></form>';
  A.sheet({
    title: isNew ? 'Новий документ' : 'Документ', save: 'Зберегти', full: true, body: body,
    onOpen: function (s) { getFiles = A.bindFiles(s.el, d.files || []); },
    onSave: function (s) {
      var v = A.formData(s.el);
      var rec = isNew ? { id: A.uid(), carId: car.id, createdAt: A.today() } : d;
      Object.assign(rec, { type: v.type, title: v.title || A.dtype(v.type).title, number: v.number, issue: v.issue || null, expiry: v.expiry || null, remind: v.remind, note: v.note, files: getFiles() });
      if (isNew) A.state.documents.push(rec);
      A.commit(car);
      A.gcFiles();
      A.toast(isNew ? 'Документ додано' : 'Збережено');
    }
  });
};
A.deleteDoc = function (id) {
  A.confirm('Видалити документ?', 'Разом із прикріпленими файлами.', 'Видалити', true).then(function (ok) {
    if (!ok) return;
    A.remove('documents', id);
    A.commit(A.car());
    A.gcFiles();
    history.back();
  });
};
