/* Шар даних: стан застосунку, автозбереження в localStorage, синхронізація з хмарою (коли доступна), імпорт/експорт. */
(function () {
  const App = (window.App = window.App || {});
  const KEY = 'gymlog.v1';
  const BACKUP_KEY = 'gymlog.v1.prev';

  App.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  App.today = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  App.num = v => {
    if (v === '' || v == null) return 0;
    const n = parseFloat(String(v).replace(',', '.'));
    return isFinite(n) ? n : 0;
  };

  const empty = () => ({ version: 1, workouts: [], customExercises: [], settings: { rest: 90, sound: true } });

  function normSet(s) {
    return { reps: App.num(s && s.reps), weight: App.num(s && s.weight), done: !!(s && s.done) };
  }
  function normWorkout(w) {
    return {
      id: String(w.id || App.uid()),
      name: String(w.name || 'Тренування'),
      date: /^\d{4}-\d{2}-\d{2}$/.test(w.date) ? w.date : App.today(),
      note: String(w.note || ''),
      finished: !!w.finished,
      demo: !!w.demo,
      createdAt: w.createdAt || Date.now(),
      updatedAt: w.updatedAt || Date.now(),
      exercises: (w.exercises || []).map(e => ({
        id: String(e.id || App.uid()),
        name: String(e.name || 'Вправа'),
        comment: String(e.comment || ''),
        sets: (e.sets || []).map(normSet)
      }))
    };
  }
  function normalize(s) {
    const out = empty();
    if (!s || typeof s !== 'object') return out;
    out.workouts = Array.isArray(s.workouts) ? s.workouts.map(normWorkout) : [];
    out.customExercises = Array.isArray(s.customExercises)
      ? s.customExercises.filter(e => e && e.name).map(e => ({ name: String(e.name), group: String(e.group || 'Власні') }))
      : [];
    out.settings = Object.assign(out.settings, s.settings || {});
    return out;
  }
  App.normalize = normalize;

  const store = (App.store = {
    state: empty(),
    status: 'local',
    listeners: [],
    onStatus: null,

    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) this.state = normalize(JSON.parse(raw));
      } catch (e) { console.warn('load failed', e); }
      try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
    },

    /** Зберегти все. touchIds — ідентифікатори змінених тренувань (оновлюємо updatedAt). */
    save(touchIds) {
      if (touchIds) [].concat(touchIds).forEach(id => {
        const w = this.get(id);
        if (w) w.updatedAt = Date.now();
      });
      try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) { console.warn('save failed', e); }
      App.remote.schedule();
    },

    get(id) { return this.state.workouts.find(w => w.id === id); },

    sorted() {
      return this.state.workouts.slice().sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt) || b.createdAt - a.createdAt);
    },

    create(data) {
      const w = normWorkout(Object.assign({ id: App.uid(), createdAt: Date.now() }, data));
      this.state.workouts.push(w);
      this.save();
      return w;
    },

    remove(id) {
      this.state.workouts = this.state.workouts.filter(w => w.id !== id);
      this.save();
    },

    /** Копія тренування на сьогодні: ті ж вправи й значення, підходи не позначені. */
    duplicate(id) {
      const src = this.get(id);
      if (!src) return null;
      return this.create({
        name: src.name,
        date: App.today(),
        exercises: src.exercises.map(e => ({
          id: App.uid(), name: e.name, comment: '',
          sets: e.sets.map(s => ({ reps: s.reps, weight: s.weight, done: false }))
        }))
      });
    },

    addCustomExercise(name, group) {
      name = name.trim();
      if (!name) return;
      if (!this.state.customExercises.some(e => e.name.toLowerCase() === name.toLowerCase()))
        this.state.customExercises.push({ name, group: group || 'Власні' });
      this.save();
    },

    removeCustomExercise(name) {
      this.state.customExercises = this.state.customExercises.filter(e => e.name !== name);
      this.save();
    },

    exportJSON() {
      return JSON.stringify({ app: 'gymlog', exportedAt: new Date().toISOString(), ...this.state }, null, 2);
    },

    /** mode: 'merge' — додати нові/оновити існуючі за id; 'replace' — замінити все. */
    importJSON(text, mode) {
      const data = normalize(JSON.parse(text));
      try { localStorage.setItem(BACKUP_KEY, JSON.stringify(this.state)); } catch (e) {}
      if (mode === 'replace') {
        this.state = data;
      } else {
        const byId = new Map(this.state.workouts.map(w => [w.id, w]));
        data.workouts.forEach(w => {
          const cur = byId.get(w.id);
          if (!cur || (w.updatedAt || 0) >= (cur.updatedAt || 0)) byId.set(w.id, w);
        });
        this.state.workouts = [...byId.values()];
        data.customExercises.forEach(e => {
          if (!this.state.customExercises.some(c => c.name === e.name)) this.state.customExercises.push(e);
        });
      }
      this.save();
      return data.workouts.length;
    },

    clearAll() {
      try { localStorage.setItem(BACKUP_KEY, JSON.stringify(this.state)); } catch (e) {}
      this.state = empty();
      this.save();
    }
  });

  /* Хмарна синхронізація: працює лише всередині Claude (artifact) — там дані користувача
     зберігаються на сервері в приватній колекції. В автономній PWA цей модуль просто вимкнений. */
  App.remote = {
    col: null,
    synced: new Map(), // docId -> JSON, що вже лежить на сервері
    timer: null,
    busy: false,

    async init(onLoaded) {
      if (!window.claude || !window.claude.use) return;
      try {
        const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
        if (!db || !user) return;
        const uid = await user.id();
        if (!uid) return;
        this.col = db.collection('data/users/' + uid);
        const snap = await this.col.get();
        const remote = { workouts: [], customExercises: null, settings: null };
        snap.docs.forEach(d => {
          const body = d.data() || {};
          this.synced.set(d.id, body.json);
          try {
            const v = JSON.parse(body.json);
            if (d.id === 'meta') { remote.customExercises = v.customExercises; remote.settings = v.settings; }
            else remote.workouts.push(v);
          } catch (e) {}
        });
        // Об'єднати: новіша версія кожного тренування перемагає.
        const st = store.state;
        const byId = new Map(st.workouts.map(w => [w.id, w]));
        remote.workouts.forEach(w => {
          const cur = byId.get(w.id);
          if (!cur || (w.updatedAt || 0) > (cur.updatedAt || 0)) byId.set(w.id, normWorkout(w));
        });
        st.workouts = [...byId.values()];
        if (remote.customExercises) remote.customExercises.forEach(e => {
          if (!st.customExercises.some(c => c.name === e.name)) st.customExercises.push(e);
        });
        if (remote.settings && !snap.empty) st.settings = Object.assign(st.settings, remote.settings);
        try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
        this.setStatus('cloud');
        onLoaded && onLoaded();
        this.flush();
      } catch (e) {
        console.warn('remote init failed', e);
      }
    },

    setStatus(s) { store.status = s; store.onStatus && store.onStatus(s); },

    schedule() {
      if (!this.col) return;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.flush(), 800);
    },

    async flush() {
      if (!this.col) return;
      if (this.busy) { this.schedule(); return; }
      this.busy = true;
      const st = store.state;
      const want = new Map();
      st.workouts.forEach(w => want.set(w.id, JSON.stringify(w)));
      want.set('meta', JSON.stringify({ customExercises: st.customExercises, settings: st.settings }));
      try {
        for (const [id, json] of want) {
          if (this.synced.get(id) !== json) {
            await this.col.doc(id).set({ json });
            this.synced.set(id, json);
          }
        }
        for (const id of [...this.synced.keys()]) {
          if (!want.has(id)) { await this.col.doc(id).delete(); this.synced.delete(id); }
        }
        this.setStatus('cloud');
      } catch (e) {
        console.warn('sync failed', e);
        this.setStatus('local');
      }
      this.busy = false;
    }
  };
})();
