/* Розрахунки: обсяг, історія вправ, особисті рекорди, порівняння тренувань. Чисті функції над App.store.state. */
(function () {
  const App = (window.App = window.App || {});
  const valid = s => s.reps > 0;
  const e1rm = s => (s.weight > 0 ? s.weight * (1 + Math.min(s.reps, 30) / 30) : 0); // формула Еплі

  const S = (App.stats = {
    e1rm,
    setVolume: s => (valid(s) ? s.reps * s.weight : 0),
    exVolume: e => e.sets.reduce((a, s) => a + S.setVolume(s), 0),
    workoutVolume: w => w.exercises.reduce((a, e) => a + S.exVolume(e), 0),
    workoutSets: w => w.exercises.reduce((a, e) => a + e.sets.filter(valid).length, 0),
    doneSets: w => w.exercises.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0),
    totalSets: w => w.exercises.reduce((a, e) => a + e.sets.length, 0),

    /** Усі виконання вправи, від старих до нових. */
    history(name) {
      const out = [];
      App.store.state.workouts.forEach(w => {
        w.exercises.forEach(e => {
          if (e.name !== name) return;
          const sets = e.sets.filter(valid);
          if (!sets.length) return;
          const top = sets.reduce((b, s) => (s.weight > b.weight || (s.weight === b.weight && s.reps > b.reps) ? s : b), sets[0]);
          out.push({
            workout: w, ex: e, date: w.date, sets,
            maxWeight: top.weight, topReps: top.reps,
            reps: sets.reduce((a, s) => a + s.reps, 0),
            volume: S.exVolume(e),
            best1rm: Math.max(...sets.map(e1rm))
          });
        });
      });
      return out.sort((a, b) => a.date.localeCompare(b.date) || a.workout.createdAt - b.workout.createdAt);
    },

    /** Останнє виконання вправи до вказаного тренування (не враховуючи його самого). */
    last(name, workout) {
      const h = S.history(name).filter(x => x.workout.id !== (workout && workout.id));
      const before = workout ? h.filter(x => x.date <= workout.date) : h;
      return (before.length ? before : h).slice(-1)[0] || null;
    },

    /** Найкращі показники вправи в усіх тренуваннях, крім вказаного. */
    bestBefore(name, workoutId) {
      let w = 0, r = 0;
      S.history(name).forEach(x => {
        if (x.workout.id === workoutId) return;
        x.sets.forEach(s => { if (s.weight > w) w = s.weight; if (e1rm(s) > r) r = e1rm(s); });
      });
      return { weight: w, e1rm: r };
    },

    /** Особисті рекорди по кожній вправі. */
    records() {
      const map = new Map();
      App.store.state.workouts.forEach(w => w.exercises.forEach(e => {
        e.sets.filter(valid).forEach(s => {
          let r = map.get(e.name);
          if (!r) map.set(e.name, (r = { name: e.name, maxWeight: 0, repsAtMax: 0, maxDate: '', best1rm: 0, maxReps: 0, sessions: new Set(), lastDate: '' }));
          if (s.weight > r.maxWeight || (s.weight === r.maxWeight && s.reps > r.repsAtMax)) {
            r.maxWeight = s.weight; r.repsAtMax = s.reps; r.maxDate = w.date;
          }
          r.best1rm = Math.max(r.best1rm, e1rm(s));
          r.maxReps = Math.max(r.maxReps, s.reps);
          r.sessions.add(w.id);
          if (w.date > r.lastDate) r.lastDate = w.date;
        });
      }));
      return [...map.values()].map(r => Object.assign(r, { sessions: r.sessions.size }))
        .sort((a, b) => b.sessions - a.sessions || a.name.localeCompare(b.name, 'uk'));
    },

    totals() {
      const ws = App.store.state.workouts;
      let exercises = 0, sets = 0, volume = 0, reps = 0;
      ws.forEach(w => w.exercises.forEach(e => {
        const vs = e.sets.filter(valid);
        if (vs.length) exercises++;
        sets += vs.length;
        vs.forEach(s => { volume += s.reps * s.weight; reps += s.reps; });
      }));
      const now = new Date();
      const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
      const weekStart = App.fmt.iso(monday);
      const thisWeek = ws.filter(w => w.date >= weekStart).length;
      const monthStart = App.today().slice(0, 8) + '01';
      const thisMonth = ws.filter(w => w.date >= monthStart).length;
      return { workouts: ws.length, exercises, sets, volume, reps, thisWeek, thisMonth, unique: S.records().length };
    },

    /** Попереднє тренування з такою ж назвою (для порівняння). */
    previousSameName(w) {
      return App.store.sorted().find(x => x.id !== w.id && x.name.trim().toLowerCase() === w.name.trim().toLowerCase() &&
        (x.date < w.date || (x.date === w.date && x.createdAt < w.createdAt))) || null;
    },

    /** Порівняння двох тренувань по спільних вправах. */
    compare(cur, prev) {
      const rows = cur.exercises.map(e => {
        const p = prev && prev.exercises.find(x => x.name === e.name);
        const a = summarize(e), b = p ? summarize(p) : null;
        return { name: e.name, cur: a, prev: b };
      });
      return {
        rows,
        volume: [S.workoutVolume(cur), prev ? S.workoutVolume(prev) : 0],
        sets: [S.workoutSets(cur), prev ? S.workoutSets(prev) : 0]
      };
    },

    /** Серія тренувань поспіль по тижнях. */
    weekStreak() {
      const weeks = new Set(App.store.state.workouts.map(w => weekKey(w.date)));
      let n = 0;
      const d = new Date();
      if (!weeks.has(weekKey(App.fmt.iso(d)))) d.setDate(d.getDate() - 7);
      while (weeks.has(weekKey(App.fmt.iso(d)))) { n++; d.setDate(d.getDate() - 7); }
      return n;
    }
  });

  function summarize(e) {
    const vs = e.sets.filter(valid);
    return {
      maxWeight: vs.length ? Math.max(...vs.map(s => s.weight)) : 0,
      reps: vs.reduce((a, s) => a + s.reps, 0),
      volume: S.exVolume(e),
      sets: vs.length
    };
  }
  function weekKey(iso) {
    const d = App.fmt.parse(iso);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return App.fmt.iso(d);
  }
})();
