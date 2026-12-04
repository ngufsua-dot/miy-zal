/* Демонстраційні дані для першого запуску. Усе з позначкою demo видаляється однією кнопкою. */
'use strict';
var A = window.A || (window.A = {});

A.seedDemo = function () {
  var today = A.today(), cur = 87650, daily = 50;
  function day(o) { return A.addDays(today, o); }
  function km(ago) { return Math.floor((cur - daily * ago) / 50) * 50; }
  var car = { id: A.uid(), brand: 'Toyota', model: 'Camry', year: 2019, vin: '4T1B11HK5KU123456', plate: 'AA 1234 BX', engine: 'combustion', engineVolume: 2.5, fuel: 'a95', gearbox: 'automatic',
    mileage: cur, mileageDate: today, purchaseDate: day(-1000), purchasePrice: 720000, purchaseMileage: km(1000), photoId: null, createdAt: day(-1000), history: [], demo: true };
  A.state.cars.push(car);
  A.state.settings.carId = car.id;
  var seeds = [
    ['engineOil', null, 550, 350, 2100, 'Toyota Центр Київ', 'Олива 0W-20, 4.5 л'],
    ['oilFilter', null, 550, 0, 320, 'Toyota Центр Київ', ''],
    ['engineOil', null, 350, 400, 2250, 'Toyota Центр Київ', 'Олива 0W-20, 4.5 л'],
    ['oilFilter', null, 350, 0, 340, 'Toyota Центр Київ', ''],
    ['engineOil', null, 150, 400, 2380, 'Toyota Центр Київ', 'Олива Toyota 0W-20, 4.5 л', 215, km(150) + 10000],
    ['oilFilter', null, 150, 0, 360, 'Toyota Центр Київ', '', 215, km(150) + 10000],
    ['cabinFilter', null, 300, 150, 650, 'AutoService Pro', 'Вугільний фільтр', 65, cur + 350],
    ['airFilter', null, 300, 100, 780, 'AutoService Pro', '', null, km(300) + 20000],
    ['brakePads', null, 240, 900, 3400, 'AutoService Pro', 'Передні колодки, перевірено диски', null, km(240) + 30000],
    ['battery', null, 600, 0, 4800, 'Магазин «Акумулятори»', 'Varta 70 Ah', 860, null],
    ['airConditioning', null, 200, 1200, 300, 'Клімат-сервіс', 'Заправка фреону, антибактеріальна обробка', 165, null],
    ['brakeFluid', null, 760, 300, 450, 'AutoService Pro', 'DOT 4', -30, null],
    ['tires', 'Встановлення зимових шин', 45, 800, 0, 'Шиномонтаж «Колесо»', 'Michelin X-Ice, 215/55 R17', 140, null],
    ['other', 'Діагностика ходової частини', 90, 600, 0, 'AutoService Pro', 'Без зауважень']
  ];
  seeds.forEach(function (s) {
    var m = { id: A.uid(), carId: car.id, category: s[0], title: s[1] || A.svc(s[0]).title, date: day(-s[2]), mileage: km(s[2]), labor: s[3], parts: s[4], station: s[5], comment: s[6],
      nextDate: s[7] != null ? day(s[7]) : null, nextMileage: s[8] || null, autoNext: false, toExpense: true, files: [], demo: true, createdAt: day(-s[2]) };
    A.state.maintenance.push(m);
    A.syncMaintenanceExpense(m);
  });
  // Пальне: заправка кожні ~9 днів
  for (var i = 0; i < 40; i++) {
    var ago = i * 9 + 2, lit = 42 + (i * 7 % 9);
    A.state.expenses.push({ id: A.uid(), carId: car.id, category: 'fuel', amount: Math.round(lit * (56 + (i % 4))), date: day(-ago), mileage: km(ago), liters: lit, note: i % 3 ? 'WOG, А-95' : 'OKKO, А-95', demo: true });
  }
  [['wash', 250, 6, 'Мийка'], ['wash', 300, 37, 'Мийка + пилосос'], ['wash', 250, 70, 'Мийка'], ['parking', 120, 12, 'Паркування в центрі'], ['parking', 80, 41, ''],
    ['insurance', 2450, 160, 'ОСЦПВ на рік'], ['parts', 650, 25, 'Щітки склоочисника'], ['repair', 1800, 110, 'Заміна лампи ближнього світла'], ['other', 400, 55, 'Омивач, 2 × 4 л']].forEach(function (x) {
    A.state.expenses.push({ id: A.uid(), carId: car.id, category: x[0], amount: x[1], date: day(-x[2]), mileage: null, liters: null, note: x[3], demo: true });
  });
  A.state.documents.push(
    { id: A.uid(), carId: car.id, type: 'insurance', title: 'ОСЦПВ', number: 'ЕР-212345678', issue: day(-160), expiry: day(205), remind: true, note: '', files: [], demo: true, createdAt: day(-160) },
    { id: A.uid(), carId: car.id, type: 'registration', title: 'Свідоцтво про реєстрацію', number: 'CXI 123456', issue: day(-1000), expiry: null, remind: false, note: '', files: [], demo: true, createdAt: day(-1000) }
  );
  A.state.reminders.push({ id: A.uid(), carId: car.id, title: 'Перевірити тиск у шинах', type: 'custom', category: null, dueDate: day(4), dueMileage: null, daysBefore: 7, kmBefore: 0, repeatMonths: 1, repeatKm: 0, enabled: true, done: false, note: '2.3 бар спереду й ззаду', createdAt: today, demo: true });
  A.syncCar(car);
  A.state.reminders.forEach(function (r) { if (r.carId === car.id) r.demo = true; });
};

A.clearDemo = function () {
  ['cars', 'maintenance', 'expenses', 'reminders', 'documents'].forEach(function (k) { A.state[k] = A.state[k].filter(function (x) { return !x.demo; }); });
  var ids = {}; A.state.cars.forEach(function (c) { ids[c.id] = true; });
  ['maintenance', 'expenses', 'reminders', 'documents'].forEach(function (k) { A.state[k] = A.state[k].filter(function (x) { return ids[x.carId]; }); });
  if (!ids[A.state.settings.carId]) A.state.settings.carId = A.state.cars[0] ? A.state.cars[0].id : '';
  A.state.notified = {};
  A.saveNow();
  A.gcFiles();
};
