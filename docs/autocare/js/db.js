/* Збереження: увесь стан — один запис в IndexedDB, файли (фото, PDF) — окремо як Blob.
   Пробіг зберігається в км, об'єм — у літрах, дати — рядком РРРР-ММ-ДД. */
'use strict';
var A = window.A || (window.A = {});

A.DEFAULT_SETTINGS = {
  distance: 'km', volume: 'l', currency: 'UAH', theme: 'system', accent: 'blue',
  carId: '', notify: false, daysBefore: 7, kmBefore: 500,
  seasonal: true, winter: '10-15', summer: '04-01', seeded: false
};

A.state = { v: 1, cars: [], maintenance: [], expenses: [], reminders: [], documents: [], settings: Object.assign({}, A.DEFAULT_SETTINGS), notified: {} };

(function () {
  var DB = 'autocare', dbp = null, memFiles = {}, memState = null;

  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error('no idb'));
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () {
        var d = r.result;
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
        if (!d.objectStoreNames.contains('files')) d.createObjectStore('files');
      };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
    return dbp;
  }
  function tx(store, mode, fn) {
    return open().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(store, mode), s = t.objectStore(store), out;
        var q = fn(s);
        if (q) q.onsuccess = function () { out = q.result; };
        t.oncomplete = function () { res(out); };
        t.onerror = t.onabort = function () { rej(t.error); };
      });
    });
  }

  A.uid = function () {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  };

  A.load = function () {
    return tx('kv', 'readonly', function (s) { return s.get('state'); }).catch(function () { return memState; }).then(function (saved) {
      if (saved && typeof saved === 'object') {
        A.state = Object.assign({ cars: [], maintenance: [], expenses: [], reminders: [], documents: [], notified: {} }, saved);
        A.state.settings = Object.assign({}, A.DEFAULT_SETTINGS, saved.settings || {});
      }
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      return A.state;
    });
  };

  var timer = null;
  A.save = function () {
    clearTimeout(timer);
    timer = setTimeout(A.saveNow, 150);
  };
  A.saveNow = function () {
    clearTimeout(timer);
    var copy = JSON.parse(JSON.stringify(A.state));
    return tx('kv', 'readwrite', function (s) { return s.put(copy, 'state'); }).catch(function (e) {
      memState = copy;
      console.warn('AutoCare: IndexedDB недоступна, дані лише в пам\'яті', e);
    });
  };
  window.addEventListener('pagehide', function () { if (timer) A.saveNow(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && timer) A.saveNow(); });

  // Файли
  A.putFile = function (id, blob) {
    return tx('files', 'readwrite', function (s) { return s.put(blob, id); }).catch(function () { memFiles[id] = blob; });
  };
  A.getFile = function (id) {
    return tx('files', 'readonly', function (s) { return s.get(id); }).catch(function () { return memFiles[id]; });
  };
  A.delFile = function (id) {
    if (!id) return Promise.resolve();
    delete memFiles[id];
    return tx('files', 'readwrite', function (s) { return s.delete(id); }).catch(function () {});
  };
  A.allFileIds = function () {
    return tx('files', 'readonly', function (s) { return s.getAllKeys(); }).catch(function () { return Object.keys(memFiles); });
  };
  A.clearFiles = function () {
    memFiles = {};
    return tx('files', 'readwrite', function (s) { return s.clear(); }).catch(function () {});
  };

  /* Стиснення фото перед збереженням (iPhone знімає 12+ Мп). */
  A.shrinkImage = function (file, max) {
    max = max || 1800;
    return new Promise(function (res) {
      if (!/^image\//.test(file.type) || /gif|svg/.test(file.type)) return res(file);
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, max / Math.max(img.width, img.height));
        if (k === 1 && file.size < 900000) { URL.revokeObjectURL(url); return res(file); }
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { res(b || file); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); res(file); };
      img.src = url;
    });
  };

  /* Додає вибрані файли як вкладення: повертає масив метаданих. */
  A.addFiles = function (fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    return Promise.all(files.map(function (f) {
      return A.shrinkImage(f).then(function (blob) {
        var id = A.uid();
        var isPdf = /pdf/.test(f.type) || /\.pdf$/i.test(f.name);
        return A.putFile(id, blob).then(function () {
          return { id: id, kind: isPdf ? 'pdf' : 'image', name: f.name || (isPdf ? 'document.pdf' : 'photo.jpg'), type: blob.type || f.type, size: blob.size, at: A.today() };
        });
      });
    }));
  };

  var urlCache = {};
  A.fileUrl = function (id) {
    if (urlCache[id]) return Promise.resolve(urlCache[id]);
    return A.getFile(id).then(function (b) { if (!b) return null; urlCache[id] = URL.createObjectURL(b); return urlCache[id]; });
  };

  // Резервна копія
  function blobToDataUrl(b) {
    return new Promise(function (res) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = function () { res(null); }; r.readAsDataURL(b); });
  }
  function dataUrlToBlob(u) {
    var m = /^data:([^;,]*)(;base64)?,(.*)$/.exec(u || '');
    if (!m) return null;
    var bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: m[1] || 'application/octet-stream' });
  }
  A.referencedFileIds = function (st) {
    st = st || A.state;
    var ids = [];
    st.cars.forEach(function (c) { if (c.photoId) ids.push(c.photoId); });
    st.maintenance.concat(st.documents).forEach(function (x) { (x.files || []).forEach(function (f) { ids.push(f.id); }); });
    return ids;
  };
  A.exportBackup = function (withFiles) {
    var data = JSON.parse(JSON.stringify(A.state));
    delete data.notified;
    var out = { app: 'AutoCare', format: 1, exportedAt: new Date().toISOString(), data: data, files: {} };
    if (!withFiles) return Promise.resolve(out);
    var ids = A.referencedFileIds();
    return Promise.all(ids.map(function (id) {
      return A.getFile(id).then(function (b) { return b ? blobToDataUrl(b) : null; }).then(function (u) { if (u) out.files[id] = u; });
    })).then(function () { return out; });
  };
  A.importBackup = function (json, mode) {
    if (!json || json.app !== 'AutoCare' || !json.data) throw new Error('Це не резервна копія AutoCare');
    var d = json.data, files = json.files || {};
    var keys = ['cars', 'maintenance', 'expenses', 'reminders', 'documents'];
    var p = Promise.resolve();
    if (mode === 'replace') {
      p = A.clearFiles().then(function () {
        keys.forEach(function (k) { A.state[k] = Array.isArray(d[k]) ? d[k] : []; });
        A.state.settings = Object.assign({}, A.DEFAULT_SETTINGS, d.settings || {}, { seeded: true });
        A.state.notified = {};
      });
    } else {
      keys.forEach(function (k) {
        var have = {};
        A.state[k].forEach(function (x) { have[x.id] = true; });
        (d[k] || []).forEach(function (x) { if (!have[x.id]) A.state[k].push(x); });
      });
    }
    return p.then(function () {
      return Promise.all(Object.keys(files).map(function (id) { var b = dataUrlToBlob(files[id]); return b ? A.putFile(id, b) : null; }));
    }).then(function () {
      if (!A.state.cars.some(function (c) { return c.id === A.state.settings.carId; })) A.state.settings.carId = A.state.cars[0] ? A.state.cars[0].id : '';
      A.state.cars.forEach(function (c) { A.syncCar(c); });
      return A.saveNow();
    });
  };

  /* Видалення файлів, на які більше ніщо не посилається. */
  A.gcFiles = function () {
    var used = {};
    A.referencedFileIds().forEach(function (id) { used[id] = true; });
    return A.allFileIds().then(function (ids) { return Promise.all((ids || []).filter(function (id) { return !used[id]; }).map(A.delFile)); });
  };
})();
