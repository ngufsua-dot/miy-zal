/* Таймер відпочинку: плаваюча панель над навігацією. Рахує від часу завершення, тому не збивається,
   якщо застосунок згорнули. Сигнал — звук + вібрація. */
(function () {
  const App = (window.App = window.App || {});
  const KEY = 'gymlog.timer';
  let endAt = 0, total = 0, tick = null, ctx = null;

  function audio() {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { ctx = null; }
    return ctx;
  }
  function beep() {
    if (!App.store.state.settings.sound) return;
    const c = audio();
    if (!c) return;
    [0, 0.25, 0.5].forEach((t, i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = i === 2 ? 1320 : 880;
      g.gain.setValueAtTime(0.0001, c.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.4, c.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t + 0.2);
      o.connect(g).connect(c.destination);
      o.start(c.currentTime + t);
      o.stop(c.currentTime + t + 0.22);
    });
  }

  const T = (App.timer = {
    start(sec) {
      audio(); // розблокувати звук у межах натискання
      total = sec;
      endAt = Date.now() + sec * 1000;
      try { localStorage.setItem(KEY, JSON.stringify({ endAt, total })); } catch (e) {}
      T.run();
    },
    add(sec) {
      if (!endAt) return T.start(sec);
      endAt += sec * 1000; total += sec;
      if (endAt < Date.now()) endAt = Date.now();
      try { localStorage.setItem(KEY, JSON.stringify({ endAt, total })); } catch (e) {}
      T.render();
    },
    stop() {
      endAt = 0;
      clearInterval(tick);
      try { localStorage.removeItem(KEY); } catch (e) {}
      T.render();
    },
    run() {
      clearInterval(tick);
      tick = setInterval(T.render, 250);
      T.render();
    },
    restore() {
      try {
        const v = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (v && v.endAt > Date.now()) { endAt = v.endAt; total = v.total; T.run(); }
      } catch (e) {}
    },
    render() {
      const bar = App.$('#timer');
      if (!endAt) { bar.hidden = true; document.body.classList.remove('has-timer'); return; }
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      bar.hidden = false;
      document.body.classList.add('has-timer');
      const m = Math.floor(left / 60), s = left % 60;
      App.$('#timer-time').textContent = m + ':' + String(s).padStart(2, '0');
      App.$('#timer-fill').style.width = (total ? (100 * left) / total : 0) + '%';
      bar.classList.toggle('done', left === 0);
      App.$('#timer-label').textContent = left === 0 ? 'Час! Наступний підхід' : 'Відпочинок';
      if (left === 0 && tick) {
        clearInterval(tick); tick = null;
        beep();
        App.haptic([200, 100, 200]);
        setTimeout(() => { if (endAt && endAt <= Date.now()) T.stop(); }, 6000);
      }
    },
    /** Вибір тривалості відпочинку. */
    picker() {
      const cur = App.store.state.settings.rest;
      const opts = [30, 45, 60, 90, 120, 150, 180, 240, 300];
      App.sheet.open(
        '<h3 class="sheet-title">Таймер відпочинку</h3>' +
        '<div class="chips big">' + opts.map(o => '<button type="button" class="chip' + (o === cur ? ' on' : '') + '" data-sec="' + o + '">' +
          (o < 60 ? o + ' с' : (o / 60) + (o % 60 ? ':' + String(o % 60).padStart(2, '0') : '') + ' хв') + '</button>').join('') + '</div>' +
        '<p class="muted small">Вибраний час стане типовим і запускатиметься після кожного виконаного підходу.</p>' +
        '<label class="switch"><input type="checkbox" id="auto-rest"' + (App.store.state.settings.autoRest !== false ? ' checked' : '') + '> Автозапуск після підходу</label>' +
        '<label class="switch"><input type="checkbox" id="snd"' + (App.store.state.settings.sound ? ' checked' : '') + '> Звуковий сигнал</label>',
        p => {
          App.$$('[data-sec]', p).forEach(b => (b.onclick = () => {
            const sec = +b.dataset.sec;
            App.store.state.settings.rest = sec;
            App.store.save();
            T.start(sec);
            App.sheet.close();
          }));
          App.$('#auto-rest', p).onchange = e => { App.store.state.settings.autoRest = e.target.checked; App.store.save(); };
          App.$('#snd', p).onchange = e => { App.store.state.settings.sound = e.target.checked; App.store.save(); };
        }
      );
    }
  });

  document.addEventListener('visibilitychange', () => { if (!document.hidden && endAt) T.run(); });
})();
