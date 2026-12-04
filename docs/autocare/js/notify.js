/* Сповіщення: системні сповіщення й значок на іконці (iOS 16.4+, лише після додавання на початковий екран),
   плюс експорт нагадувань у Календар (.ics) — він спрацьовує, навіть коли застосунок закритий. */
'use strict';
var A = window.A || (window.A = {});

(function () {
  A.isStandalone = function () { return !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)); };
  A.isIOS = function () { return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); };
  A.canNotify = function () { return 'Notification' in window && 'serviceWorker' in navigator; };
  A.permission = function () { return A.canNotify() ? Notification.permission : 'unsupported'; };

  A.enableNotifications = function () {
    if (!A.canNotify()) {
      return Promise.resolve(A.isIOS() && !A.isStandalone() ? 'install' : 'unsupported');
    }
    return Notification.requestPermission().then(function (p) {
      A.state.settings.notify = p === 'granted';
      A.save();
      if (p === 'granted') show('AutoCare', 'Сповіщення увімкнено. Нагадаємо про ТО й документи.', 'test');
      A.checkNotifications(true);
      return p;
    });
  };

  function show(title, body, tag) {
    if (!A.canNotify() || Notification.permission !== 'granted') return Promise.resolve();
    var opts = { body: body, tag: tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: './#/reminders' } };
    return navigator.serviceWorker.getRegistration().then(function (reg) {
      if (reg && reg.showNotification) return reg.showNotification(title, opts);
      try { new Notification(title, opts); } catch (e) {}
    }).catch(function () {});
  }

  /* Викликається при запуску й щоразу, коли застосунок відкривають. */
  A.checkNotifications = function (force) {
    var st = A.state, count = 0, toShow = [];
    st.notified = st.notified || {};
    st.cars.forEach(function (car) {
      A.dueItems(car).forEach(function (i) {
        if (i.status === 0) return;
        count++;
        var key = i.r.id + '|' + i.status + '|' + (i.r.dueDate || '') + '|' + (i.r.dueMileage || '');
        if (!st.notified[key]) toShow.push({ key: key, car: car, i: i });
      });
    });
    if ('setAppBadge' in navigator) {
      (count ? navigator.setAppBadge(count) : navigator.clearAppBadge()).catch(function () {});
    }
    if (!st.settings.notify || A.permission() !== 'granted') return;
    toShow.slice(0, 5).forEach(function (x) {
      var multi = st.cars.length > 1 ? A.carName(x.car) + ': ' : '';
      show((x.i.status === 2 ? '⚠️ ' : '🔔 ') + x.i.r.title, multi + A.remainingText(x.i), x.i.r.id);
      st.notified[x.key] = A.today();
    });
    // Прибираємо старі позначки
    Object.keys(st.notified).forEach(function (k) { if (A.daysBetween(st.notified[k], A.today()) > 400) delete st.notified[k]; });
    if (toShow.length) A.save();
  };

  // ---------- Календар (.ics) ----------
  function icsEsc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function d8(s) { return s.replace(/-/g, ''); }
  A.exportIcs = function (reminders) {
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AutoCare//UK', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:AutoCare'];
    var n = 0, stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    reminders.forEach(function (r) {
      var car = A.state.cars.find(function (c) { return c.id === r.carId; }) || A.car();
      var date = r.dueDate, extra = '';
      if (r.dueMileage) {
        var est = A.estimateDate(r.dueMileage, car);
        if (!date || (est && est < date)) { date = est || date; extra = 'Орієнтовно, за середнім пробігом. Ціль: ' + A.dist(r.dueMileage) + '.'; }
        if (!date) { date = A.addDays(A.today(), Math.round((r.dueMileage - car.mileage) / A.FALLBACK_DAILY)); extra = 'Орієнтовно. Ціль: ' + A.dist(r.dueMileage) + '.'; }
      }
      if (!date) return;
      if (date < A.today()) date = A.today();
      n++;
      var desc = [A.carName(car), extra, r.note].filter(Boolean).join('\n');
      lines.push('BEGIN:VEVENT', 'UID:' + r.id + '@autocare', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + d8(date), 'DTEND;VALUE=DATE:' + d8(A.addDays(date, 1)),
        'SUMMARY:' + icsEsc('🚗 ' + r.title), 'DESCRIPTION:' + icsEsc(desc), 'TRANSP:TRANSPARENT');
      if (r.daysBefore) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(r.title), 'TRIGGER:' + (r.daysBefore > 1 ? '-P' + (r.daysBefore - 1) + 'DT14H' : '-PT14H'), 'END:VALARM');
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(r.title), 'TRIGGER:PT10H', 'END:VALARM', 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    if (!n) return A.toast('Немає нагадувань із датою');
    var blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'autocare-reminders.ics'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    A.toast(n + ' ' + A.plural(n, 'подію', 'події', 'подій') + ' для Календаря — натисніть «Додати все»');
  };
})();
