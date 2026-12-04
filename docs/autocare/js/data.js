/* Довідники: категорії ТО й витрат, характеристики авто, типи документів і нагадувань. */
'use strict';
var A = window.A || (window.A = {});

A.SERVICE = [
  { id: 'engineOil', title: 'Заміна моторної оливи', short: 'Олива', icon: '🛢️', color: '#ff9f0a', km: 10000, months: 12 },
  { id: 'oilFilter', title: 'Заміна масляного фільтра', short: 'Масляний фільтр', icon: '🧴', color: '#ff9f0a', km: 10000, months: 12 },
  { id: 'airFilter', title: 'Заміна повітряного фільтра', short: 'Повітряний фільтр', icon: '💨', color: '#30b0c7', km: 20000, months: 24 },
  { id: 'cabinFilter', title: 'Заміна салонного фільтра', short: 'Салонний фільтр', icon: '🌬️', color: '#30b0c7', km: 15000, months: 12 },
  { id: 'fuelFilter', title: 'Заміна паливного фільтра', short: 'Паливний фільтр', icon: '⛽', color: '#5e5ce6', km: 40000, months: 48 },
  { id: 'brakePads', title: 'Заміна гальмівних колодок', short: 'Колодки', icon: '🛑', color: '#ff453a', km: 30000, months: null },
  { id: 'brakeFluid', title: 'Заміна гальмівної рідини', short: 'Гальмівна рідина', icon: '💧', color: '#ff453a', km: null, months: 24 },
  { id: 'coolant', title: 'Заміна охолоджувальної рідини', short: 'Антифриз', icon: '🌡️', color: '#64d2ff', km: 60000, months: 48 },
  { id: 'sparkPlugs', title: 'Заміна свічок запалювання', short: 'Свічки', icon: '⚡', color: '#ffd60a', km: 30000, months: 36 },
  { id: 'timingBelt', title: 'Заміна ременя ГРМ', short: 'Ремінь ГРМ', icon: '⚙️', color: '#bf5af2', km: 90000, months: 60 },
  { id: 'battery', title: 'Заміна акумулятора', short: 'Акумулятор', icon: '🔋', color: '#32d74b', km: null, months: 48 },
  { id: 'airConditioning', title: 'Обслуговування кондиціонера', short: 'Кондиціонер', icon: '❄️', color: '#0a84ff', km: null, months: 12 },
  { id: 'tires', title: 'Заміна шин', short: 'Шини', icon: '🛞', color: '#8e8e93', km: null, months: 6 },
  { id: 'other', title: 'Інші ремонтні роботи', short: 'Інше', icon: '🔧', color: '#ac8e68', km: null, months: null }
];

A.EXPENSE = [
  { id: 'fuel', title: 'Пальне', icon: '⛽', color: '#1a73ff' },
  { id: 'maintenance', title: 'ТО', icon: '🔧', color: '#ff800d' },
  { id: 'repair', title: 'Ремонт', icon: '🔨', color: '#eb423d' },
  { id: 'parts', title: 'Запчастини', icon: '⚙️', color: '#8f59f2' },
  { id: 'wash', title: 'Мийка', icon: '🫧', color: '#26bfd9' },
  { id: 'insurance', title: 'Страхування', icon: '🛡️', color: '#33b866' },
  { id: 'tires', title: 'Шини', icon: '🛞', color: '#737885' },
  { id: 'parking', title: 'Паркування', icon: '🅿️', color: '#f2bf1a' },
  { id: 'other', title: 'Інше', icon: '•••', color: '#a68061' }
];

A.ENGINE = [['combustion', 'ДВЗ'], ['hybrid', 'Гібрид'], ['plugInHybrid', 'Плагін-гібрид'], ['electric', 'Електро']];
A.FUEL = [['a92', 'Бензин А-92'], ['a95', 'Бензин А-95'], ['a98', 'Бензин А-98'], ['diesel', 'Дизель'], ['lpg', 'Газ (LPG)'], ['petrolLpg', 'Бензин + газ'], ['electricity', 'Електроенергія']];
A.GEARBOX = [['manual', 'Механічна'], ['automatic', 'Автоматична'], ['robot', 'Робот'], ['cvt', 'Варіатор']];

A.REMINDER = [
  { id: 'maintenance', title: 'Технічне обслуговування', icon: '🔧' },
  { id: 'insurance', title: 'Страхування', icon: '🛡️' },
  { id: 'inspection', title: 'Техогляд', icon: '✅' },
  { id: 'tires', title: 'Сезонна заміна шин', icon: '🛞' },
  { id: 'document', title: 'Документ', icon: '📄' },
  { id: 'custom', title: 'Інше', icon: '🔔' }
];

A.DOCUMENT = [
  { id: 'registration', title: 'Свідоцтво про реєстрацію', icon: '🪪', reminder: 'document' },
  { id: 'insurance', title: 'Страховий поліс', icon: '🛡️', reminder: 'insurance' },
  { id: 'serviceBook', title: 'Сервісна книжка', icon: '📘', reminder: 'document' },
  { id: 'receipt', title: 'Чеки за ремонт', icon: '🧾', reminder: 'document' },
  { id: 'warranty', title: 'Гарантійні документи', icon: '📜', reminder: 'document' },
  { id: 'inspection', title: 'Техогляд', icon: '✅', reminder: 'inspection' },
  { id: 'other', title: 'Інші документи', icon: '📁', reminder: 'document' }
];

A.CURRENCY = { UAH: ['₴', 'Гривня (₴)'], USD: ['$', 'Долар США ($)'], EUR: ['€', 'Євро (€)'], PLN: ['zł', 'Злотий (zł)'] };

A.byId = function (list, id) { return list.find(function (x) { return x.id === id; }) || list[list.length - 1]; };
A.svc = function (id) { return A.byId(A.SERVICE, id); };
A.exc = function (id) { return A.byId(A.EXPENSE, id); };
A.rtype = function (id) { return A.byId(A.REMINDER, id); };
A.dtype = function (id) { return A.byId(A.DOCUMENT, id); };
A.pairTitle = function (list, id) { var p = list.find(function (x) { return x[0] === id; }); return p ? p[1] : ''; };
