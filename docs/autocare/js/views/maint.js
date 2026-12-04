/* Обслуговування: журнал ТО з пошуком і фільтрами, картка запису, форма з автоматичним розрахунком наступного ТО. */
'use strict';
A.V = A.V || {};
A.ui = A.ui || { mq: '', mcat: '', myear: '', eq: '', ecat: '', eperiod: 'month', estat: 'month' };

A.V.maint = {
  render: function () {
    var car = A.car();
    if (!car) return A.V.home.render();
    var all = A.sortByDate(A.ofCar('maintenance', car)), u = A.ui;
    var years = all.map(function (m) { return m.date.slice(0, 4); }).filter(function (y, i, a) { return a.indexOf(y) === i; });
    var q = u.mq.toLowerCase();
    var list = all.filter(function (m) {
      if (u.mcat && m.category !== u.mcat) return false;
      if (u.myear && m.date.slice(0, 4) !== u.myear) return false;
      if (q) return [m.title, m.station, m.comment, A.svc(m.category).title].join(' ').toLowerCase().indexOf(q) >= 0;
      return true;
    });
    var total = list.reduce(function (s, m) { return s + (+m.labor || 0) + (+m.parts || 0); }, 0);
    var usedCats = A.SERVICE.filter(function (c) { return all.some(function (m) { return m.category === c.id; }); });

    var h = A.carHeader('Обслуговування');
    h += '<div class="search">' + A.icon('search') + '<input type="search" id="mq" placeholder="Пошук: робота, СТО, коментар" value="' + A.esc(u.mq) + '"></div>';
    h += '<div class="chips"><button type="button" class="chip ' + (!u.mcat ? 'on' : '') + '" data-mcat="">Усі</button>' +
      usedCats.map(function (c) { return '<button type="button" class="chip ' + (u.mcat === c.id ? 'on' : '') + '" data-mcat="' + c.id + '">' + c.icon + ' ' + c.short + '</button>'; }).join('') + '</div>';
    if (years.length > 1) h += '<div class="chips sm"><button type="button" class="chip ' + (!u.myear ? 'on' : '') + '" data-myear="">Усі роки</button>' + years.map(function (y) { return '<button type="button" class="chip ' + (u.myear === y ? 'on' : '') + '" data-myear="' + y + '">' + y + '</button>'; }).join('') + '</div>';

    // Стан за категоріями (наступні ТО)
    if (!u.mcat && !q && !u.myear) {
      var due = A.dueItems(car).filter(function (i) { return i.r.type === 'maintenance'; });
      if (due.length) {
        h += '<section><div class="sec"><b>План обслуговування</b><button type="button" class="link" data-go="reminders">Нагадування</button></div><div class="plan">' + due.map(function (i) {
          var c = A.svc(i.r.category || 'other');
          return '<button type="button" class="plan-item st-' + A.STATUS[i.status].c + '" data-act="edit-rem" data-id="' + i.r.id + '">' + A.badge(c.icon, c.color, 'sm') +
            '<b>' + A.esc(c.id === 'other' ? i.r.title : c.short) + '</b><small>' + A.esc(A.remainingText(i)) + '</small>' +
            '<div class="meter"><i style="width:' + Math.round(Math.min(1, i.progress != null ? i.progress : i.status === 2 ? 1 : 0.3) * 100) + '%"></i></div></button>';
        }).join('') + '</div></section>';
      }
    }

    h += '<div class="sec"><b>Журнал</b><small class="muted">' + list.length + ' ' + A.plural(list.length, 'запис', 'записи', 'записів') + (total ? ' · ' + A.money(total) : '') + '</small></div>';
    if (!list.length) {
      h += all.length ? A.empty('🔍', 'Нічого не знайдено', 'Змініть пошук або фільтр.') :
        A.empty('🔧', 'Журнал порожній', 'Додайте першу заміну оливи, фільтрів чи інші роботи — AutoCare розрахує наступне ТО.', '<button type="button" class="btn primary" data-act="add-maint">' + A.icon('plus') + 'Додати запис</button>');
    } else {
      var groups = {};
      list.forEach(function (m) { var k = m.date.slice(0, 7); (groups[k] = groups[k] || []).push(m); });
      Object.keys(groups).forEach(function (k) {
        h += '<div class="grp-h">' + A.monthTitle(k) + '</div><div class="list">' + groups[k].map(A.maintRow).join('') + '</div>';
      });
    }
    h += '<button type="button" class="fab" data-act="add-maint" aria-label="Додати запис ТО">' + A.icon('plus') + '</button>';
    return h;
  },
  bind: function (root) {
    var inp = root.querySelector('#mq');
    if (inp) inp.addEventListener('input', function () {
      A.ui.mq = inp.value;
      var pos = inp.selectionStart;
      A.refresh();
      var n = document.getElementById('mq'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {}
    });
    root.querySelectorAll('[data-mcat]').forEach(function (b) { b.onclick = function () { A.ui.mcat = b.dataset.mcat; A.refresh(); }; });
    root.querySelectorAll('[data-myear]').forEach(function (b) { b.onclick = function () { A.ui.myear = b.dataset.myear; A.refresh(); }; });
  }
};

A.V.maintDetail = {
  render: function (id) {
    var m = A.find('maintenance', id);
    if (!m) return '<header class="top"><button type="button" class="icon-btn" data-back>' + A.icon('back') + '</button><h1>Запис не знайдено</h1></header>';
    var c = A.svc(m.category), total = (+m.labor || 0) + (+m.parts || 0);
    var h = '<header class="top"><button type="button" class="icon-btn" data-back aria-label="Назад">' + A.icon('back') + '</button><div class="grow"></div>' +
      '<button type="button" class="btn sm" data-act="edit-maint" data-id="' + m.id + '">' + A.icon('edit') + 'Змінити</button></header>';
    h += '<section class="detail-head">' + A.badge(c.icon, c.color, 'lg') + '<h1>' + A.esc(m.title || c.title) + '</h1><span class="muted">' + c.short + '</span></section>';
    h += '<section class="card kv">' +
      '<div><span>Дата</span><b>' + A.fmtDate(m.date, true) + '</b></div>' +
      '<div><span>Пробіг</span><b>' + A.dist(m.mileage) + '</b></div>' +
      (m.station ? '<div><span>СТО</span><b>' + A.esc(m.station) + '</b></div>' : '') +
      '<div><span>Робота</span><b>' + A.money(m.labor || 0) + '</b></div>' +
      '<div><span>Запчастини</span><b>' + A.money(m.parts || 0) + '</b></div>' +
      '<div class="tot"><span>Разом</span><b>' + A.money(total) + '</b></div></section>';
    if (m.nextDate || m.nextMileage) {
      h += '<section class="card"><div class="card-h"><b>Наступне ТО</b></div><div class="kv inline">' +
        (m.nextMileage ? '<div><span>Пробіг</span><b>' + A.dist(m.nextMileage) + '</b></div>' : '') +
        (m.nextDate ? '<div><span>Дата</span><b>' + A.fmtDate(m.nextDate, true) + '</b></div>' : '') + '</div></section>';
    }
    if (m.comment) h += '<section class="card"><div class="card-h"><b>Коментар</b></div><p class="pre">' + A.esc(m.comment) + '</p></section>';
    if ((m.files || []).length) h += '<section class="card"><div class="card-h"><b>Фото й документи</b></div><div class="thumbs ro">' + m.files.map(A.thumb).join('') + '</div></section>';
    h += '<button type="button" class="btn ghost danger-text wide" data-act="del-maint" data-id="' + m.id + '">' + A.icon('trash') + 'Видалити запис</button>';
    return h;
  },
  bind: function (root) {
    A.loadThumbs(root);
    root.querySelectorAll('.thumbs.ro .thumb').forEach(function (t) { t.onclick = function () { A.openFile(t.dataset.file); }; });
  }
};

A.forms = A.forms || {};
A.forms.maint = function (m, presetCat) {
  var car = A.car(), isNew = !m;
  m = m || { category: presetCat || 'engineOil', title: '', date: A.today(), mileage: car.mileage, labor: null, parts: null, station: '', comment: '', nextDate: null, nextMileage: null, files: [], toExpense: true, autoNext: true };
  var stations = A.ofCar('maintenance', car).map(function (x) { return x.station; }).filter(function (s, i, a) { return s && a.indexOf(s) === i; });
  var body = '<form class="form" onsubmit="return false">' +
    '<div class="cat-grid">' + A.SERVICE.map(function (c) { return '<button type="button" class="cat ' + (c.id === m.category ? 'on' : '') + '" data-cat="' + c.id + '" style="--c:' + c.color + '"><span>' + c.icon + '</span>' + c.short + '</button>'; }).join('') + '</div>' +
    '<div class="group">' + A.f.text('title', 'Назва роботи', m.title || A.svc(m.category).title, 'Напр. «Заміна оливи 5W-30»') +
    '<div class="two">' + A.f.date('date', 'Дата', m.date) + A.f.num('mileage', 'Пробіг', A.inDist(m.mileage), A.distUnit()) + '</div>' +
    A.f.text('station', 'СТО', m.station, 'Назва сервісу', 'list="stations" autocomplete="off"') + '<datalist id="stations">' + stations.map(function (s) { return '<option value="' + A.esc(s) + '">'; }).join('') + '</datalist></div>' +
    '<div class="group"><div class="two">' + A.f.num('labor', 'Робота', m.labor, A.cur()) + A.f.num('parts', 'Запчастини', m.parts, A.cur()) + '</div>' +
    A.f.toggle('toExpense', 'Додати до витрат', m.toExpense !== false, 'Сума потрапить у статистику витрат (категорія «ТО»)') + '</div>' +
    '<div class="group"><div class="card-h"><b>Наступне ТО</b><small class="muted" id="next-hint"></small></div>' +
    A.f.toggle('autoNext', 'Розрахувати автоматично', m.autoNext !== false, 'За вашою історією або регламентом') +
    '<div class="two">' + A.f.num('nextMileage', 'При пробігу', A.inDist(m.nextMileage), A.distUnit()) + A.f.date('nextDate', 'Не пізніше', m.nextDate) + '</div></div>' +
    '<div class="group">' + A.f.area('comment', 'Коментар', m.comment, 'Що саме замінили, артикули, рекомендації майстра') + A.filesEditor(m.files || []) + '</div>' +
    '</form>';
  var cat = m.category, titleTouched = !isNew && m.title && m.title !== A.svc(m.category).title, getFiles;
  A.sheet({
    title: isNew ? 'Новий запис ТО' : 'Редагування', save: 'Зберегти', full: true, body: body,
    onOpen: function (s) {
      var el = s.el;
      getFiles = A.bindFiles(el, m.files || []);
      var tIn = el.querySelector('[name=title]');
      tIn.addEventListener('input', function () { titleTouched = true; });
      function recalc() {
        var d = A.formData(el);
        var hint = el.querySelector('#next-hint');
        var auto = el.querySelector('[name=autoNext]').checked;
        el.querySelectorAll('[name=nextMileage],[name=nextDate]').forEach(function (x) { x.disabled = auto; });
        if (!auto) { hint.textContent = ''; return; }
        var sug = A.suggestNext(cat, d.date, A.fromDist(d.mileage), car, m.id);
        el.querySelector('[name=nextMileage]').value = sug.mileage ? A.inDist(sug.mileage) : '';
        el.querySelector('[name=nextDate]').value = sug.date || '';
        hint.textContent = cat === 'other' ? 'вкажіть вручну' : sug.history ? 'за вашою історією' : 'за регламентом';
        if (cat === 'other') { el.querySelector('[name=autoNext]').checked = false; recalc(); }
      }
      el.querySelectorAll('.cat').forEach(function (b) {
        b.onclick = function () {
          cat = b.dataset.cat;
          el.querySelectorAll('.cat').forEach(function (x) { x.classList.toggle('on', x === b); });
          if (!titleTouched) tIn.value = cat === 'other' ? '' : A.svc(cat).title;
          recalc();
        };
      });
      ['date', 'mileage', 'autoNext'].forEach(function (n) { el.querySelector('[name=' + n + ']').addEventListener('change', recalc); });
      el.querySelector('[name=mileage]').addEventListener('input', recalc);
      if (m.autoNext !== false) recalc(); else el.querySelector('#next-hint').textContent = '';
    },
    onSave: function (s) {
      var d = A.formData(s.el);
      if (!d.date) return A.invalid(s.el, 'date', 'Вкажіть дату');
      if (d.mileage == null) return A.invalid(s.el, 'mileage', 'Вкажіть пробіг');
      var rec = isNew ? { id: A.uid(), carId: car.id, createdAt: A.today() } : m;
      Object.assign(rec, {
        category: cat, title: d.title || A.svc(cat).title, date: d.date, mileage: A.fromDist(d.mileage),
        labor: d.labor || 0, parts: d.parts || 0, station: d.station, comment: d.comment,
        nextMileage: A.fromDist(d.nextMileage), nextDate: d.nextDate || null, autoNext: d.autoNext, toExpense: d.toExpense, files: getFiles()
      });
      if (isNew) A.state.maintenance.push(rec);
      A.bumpMileage(car, rec.mileage, rec.date);
      A.syncMaintenanceExpense(rec);
      A.commit(car);
      A.gcFiles();
      A.toast(isNew ? 'Запис додано' : 'Збережено');
    }
  });
};

A.deleteMaint = function (id) {
  var m = A.find('maintenance', id);
  if (!m) return;
  A.confirm('Видалити запис?', 'Пов\'язану витрату теж буде видалено.', 'Видалити', true).then(function (ok) {
    if (!ok) return;
    A.remove('maintenance', id);
    A.state.expenses = A.state.expenses.filter(function (e) { return e.maintenanceId !== id; });
    A.commit(A.car());
    A.gcFiles();
    if (location.hash.indexOf('maint/') >= 0) history.back();
    A.toast('Запис видалено');
  });
};
