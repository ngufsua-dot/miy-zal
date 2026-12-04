/* Утиліти інтерфейсу: форматування, екранування, тости, нижні панелі, підтвердження, іконки. */
(function () {
  const App = (window.App = window.App || {});

  App.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  App.views = App.views || {};
  App.$ = (sel, root) => (root || document).querySelector(sel);
  App.$$ = (sel, root) => [...(root || document).querySelectorAll(sel)];

  const MONTHS = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
  const MONTHS_N = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
  const DAYS = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

  App.fmt = {
    parse: iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); },
    iso: d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'),
    date(iso, withYear) {
      const d = App.fmt.parse(iso);
      const y = withYear || d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '';
      return d.getDate() + ' ' + MONTHS[d.getMonth()] + y;
    },
    dateDay(iso) { const d = App.fmt.parse(iso); return DAYS[d.getDay()] + ', ' + App.fmt.date(iso); },
    short(iso) { const d = App.fmt.parse(iso); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0'); },
    month(iso) { const d = App.fmt.parse(iso); return MONTHS_N[d.getMonth()] + ' ' + d.getFullYear(); },
    relative(iso) {
      const diff = Math.round((App.fmt.parse(App.today()) - App.fmt.parse(iso)) / 864e5);
      if (diff === 0) return 'сьогодні';
      if (diff === 1) return 'вчора';
      if (diff > 1 && diff < 7) return diff + ' ' + App.fmt.plural(diff, 'день', 'дні', 'днів') + ' тому';
      return App.fmt.date(iso);
    },
    kg(n) { return App.fmt.n(n) + ' кг'; },
    n(n) { return (Math.round(n * 100) / 100).toLocaleString('uk-UA'); },
    big(n) {
      if (n >= 1e6) return (n / 1e6).toLocaleString('uk-UA', { maximumFractionDigits: 1 }) + ' млн';
      if (n >= 1e4) return (n / 1e3).toLocaleString('uk-UA', { maximumFractionDigits: 1 }) + ' тис';
      return Math.round(n).toLocaleString('uk-UA');
    },
    plural(n, one, few, many) {
      const m10 = n % 10, m100 = n % 100;
      if (m10 === 1 && m100 !== 11) return one;
      if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
      return many;
    },
    sets(sets) { return sets.map(s => s.reps + '×' + App.fmt.n(s.weight)).join(', '); },
    delta(a, b, unit) {
      const d = Math.round((a - b) * 100) / 100;
      if (!d) return '<span class="d0">=</span>';
      return '<span class="' + (d > 0 ? 'dup' : 'ddown') + '">' + (d > 0 ? '+' : '−') + App.fmt.n(Math.abs(d)) + (unit ? ' ' + unit : '') + '</span>';
    }
  };

  /* Іконки (SVG, без зовнішніх файлів) */
  const P = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    up: '<path d="M18 15l-6-6-6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    check: '<path d="M5 12l5 5L20 7"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    note: '<path d="M5 4h14v16H5zM9 9h6M9 13h6M9 17h3"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
    fire: '<path d="M12 22c4 0 7-3 7-7 0-3-2-5-3-7-1 2-2 3-3 3 0-3-1-6-4-9 0 4-4 6-4 12 0 4 3 8 7 8z"/>',
    play: '<path d="M7 5l12 7-12 7z"/>',
    cloud: '<path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.6 1.5A3.3 3.3 0 0 0 7 18z"/>'
  };
  App.icon = (name, cls) => '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[name] || '') + '</svg>';

  /* Тост */
  let toastTimer;
  App.toast = (msg, action) => {
    const t = App.$('#toast');
    t.innerHTML = '<span>' + App.esc(msg) + '</span>' + (action ? '<button type="button" class="toast-act">' + App.esc(action.label) + '</button>' : '');
    t.hidden = false;
    t.classList.add('show');
    if (action) App.$('.toast-act', t).onclick = () => { action.run(); hide(); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hide, action ? 5000 : 2200);
    function hide() { t.classList.remove('show'); setTimeout(() => (t.hidden = true), 250); }
  };

  /* Нижня панель (bottom sheet) */
  App.sheet = {
    open(html, onMount) {
      const root = App.$('#sheet');
      root.innerHTML = '<div class="sheet-bg" data-close></div><div class="sheet-panel" role="dialog" aria-modal="true"><div class="grab"></div>' + html + '</div>';
      root.hidden = false;
      requestAnimationFrame(() => root.classList.add('open'));
      root.onclick = e => { if (e.target.closest('[data-close]')) App.sheet.close(); };
      document.body.classList.add('locked');
      onMount && onMount(App.$('.sheet-panel', root));
    },
    close() {
      const root = App.$('#sheet');
      root.classList.remove('open');
      document.body.classList.remove('locked');
      setTimeout(() => { if (!root.classList.contains('open')) { root.hidden = true; root.innerHTML = ''; } }, 220);
    }
  };

  /* Підтвердження всередині сторінки (замість window.confirm) */
  App.confirm = (title, text, okLabel, onOk, danger) => {
    App.sheet.open(
      '<h3 class="sheet-title">' + App.esc(title) + '</h3><p class="muted">' + App.esc(text) + '</p>' +
      '<div class="row gap"><button type="button" class="btn ghost grow" data-close>Скасувати</button>' +
      '<button type="button" class="btn grow ' + (danger ? 'danger' : 'primary') + '" id="cfm-ok">' + App.esc(okLabel) + '</button></div>',
      p => { App.$('#cfm-ok', p).onclick = () => { App.sheet.close(); onOk(); }; }
    );
  };

  App.haptic = ms => { try { navigator.vibrate && navigator.vibrate(ms || 10); } catch (e) {} };
})();
