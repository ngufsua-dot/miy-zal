/* Звіт для друку / PDF: «Друк» → на iPhone жест розведення на прев'ю або «Поділитися» → «Зберегти у Файли». */
'use strict';
var A = window.A || (window.A = {});

A.buildReport = function (car) {
  var m = A.sortByDate(A.ofCar('maintenance', car)), e = A.ofCar('expenses', car), due = A.dueItems(car);
  var total = A.sum(e), cats = A.byCategory(e);
  var h = '<div class="rep"><div class="rep-h"><div><h1>' + A.esc(A.carName(car)) + '</h1><p>' + car.year + (car.plate ? ' · ' + A.esc(car.plate) : '') + (car.vin ? ' · VIN ' + A.esc(car.vin) : '') + '</p></div>' +
    '<div class="rep-meta">AutoCare · звіт від ' + A.fmtShortDate(A.today()) + '<br>Пробіг: <b>' + A.dist(car.mileage) + '</b></div></div>';
  h += '<h2>Підсумок</h2><table><tr><td>Записів ТО</td><td>' + m.length + '</td><td>Витрат усього</td><td>' + A.money(total) + '</td></tr>' +
    '<tr><td>Стан</td><td>' + A.STATUS[A.health(car)].t + '</td><td>Пальне, ' + A.volUnit() + '/100 ' + A.distUnit() + '</td><td>' + (A.consumption(car) ? A.num(A.toVol(A.consumption(car)) / A.toDist(100) * 100, 1) : '—') + '</td></tr></table>';
  if (due.length) {
    h += '<h2>Заплановане обслуговування</h2><table><thead><tr><th>Що</th><th>Пробіг</th><th>Дата</th><th>Стан</th></tr></thead><tbody>' + due.map(function (i) {
      return '<tr><td>' + A.esc(i.r.title) + '</td><td>' + (i.r.dueMileage ? A.dist(i.r.dueMileage) : '—') + '</td><td>' + (i.r.dueDate ? A.fmtShortDate(i.r.dueDate) : '—') + '</td><td>' + A.esc(A.remainingText(i)) + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  h += '<h2>Історія обслуговування</h2>' + (m.length ? '<table><thead><tr><th>Дата</th><th>Пробіг</th><th>Робота</th><th>СТО</th><th class="r">Сума</th></tr></thead><tbody>' + m.map(function (x) {
    return '<tr><td>' + A.fmtShortDate(x.date) + '</td><td>' + A.dist(x.mileage) + '</td><td><b>' + A.esc(x.title) + '</b>' + (x.comment ? '<br><small>' + A.esc(x.comment) + '</small>' : '') + '</td><td>' + A.esc(x.station || '') + '</td><td class="r">' + A.money((+x.labor || 0) + (+x.parts || 0)) + '</td></tr>';
  }).join('') + '</tbody></table>' : '<p>Записів немає.</p>');
  if (cats.length) {
    h += '<h2>Витрати за категоріями</h2><table><tbody>' + cats.map(function (c) { return '<tr><td>' + c.cat.title + '</td><td class="r">' + A.money(c.total) + '</td><td class="r">' + Math.round(c.total / total * 100) + '%</td></tr>'; }).join('') +
      '<tr class="tot"><td>Разом</td><td class="r">' + A.money(total) + '</td><td></td></tr></tbody></table>';
    var yrs = A.yearly(e);
    h += '<h2>Витрати по роках</h2><table><tbody>' + yrs.map(function (y) { return '<tr><td>' + y.label + '</td><td class="r">' + A.money(y.total) + '</td></tr>'; }).join('') + '</tbody></table>';
  }
  return h + '</div>';
};

A.showReport = function () {
  var car = A.car();
  if (!car) return A.toast('Спершу додайте автомобіль');
  var html = A.buildReport(car);
  A.sheet({
    title: 'Звіт PDF', cancel: 'Закрити', full: true,
    body: '<div class="note">' + A.icon('info') + '<span>Натисніть «Друк / PDF», далі в меню друку — «Поділитися» → «Зберегти у Файли», щоб отримати PDF.</span></div>' +
      '<div class="row gap"><button type="button" class="btn primary grow" id="rep-print">' + A.icon('print') + 'Друк / PDF</button><button type="button" class="btn" id="rep-share">' + A.icon('share') + 'HTML</button></div>' +
      '<div class="rep-wrap">' + html + '</div>',
    onOpen: function (s) {
      s.el.querySelector('#rep-print').onclick = function () {
        var p = document.getElementById('print');
        p.innerHTML = html;
        setTimeout(function () { window.print(); }, 50);
      };
      s.el.querySelector('#rep-share').onclick = function () {
        var css = document.getElementById('rep-css') ? '' : '';
        var doc = '<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AutoCare — ' + A.esc(A.carName(car)) + '</title><style>' + A.REPORT_CSS + '</style></head><body>' + html + css + '</body></html>';
        A.shareFile(new Blob([doc], { type: 'text/html' }), 'AutoCare-' + A.carName(car).replace(/\s+/g, '-') + '-' + A.today() + '.html', 'Звіт AutoCare');
      };
    }
  });
};

A.REPORT_CSS = 'body{font:13px/1.45 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#111;margin:24px}.rep h1{font-size:22px;margin:0}.rep h2{font-size:15px;margin:22px 0 6px;border-bottom:2px solid #111;padding-bottom:3px}.rep-h{display:flex;justify-content:space-between;gap:16px;align-items:flex-end;border-bottom:1px solid #ccc;padding-bottom:10px}.rep-h p{margin:2px 0 0;color:#555}.rep-meta{text-align:right;color:#555;font-size:12px}.rep table{width:100%;border-collapse:collapse}.rep td,.rep th{padding:5px 6px;border-bottom:1px solid #e3e3e3;text-align:left;vertical-align:top}.rep th{font-size:11px;text-transform:uppercase;color:#666}.rep .r{text-align:right;white-space:nowrap}.rep small{color:#666}.rep tr.tot td{font-weight:700;border-top:2px solid #111}';
