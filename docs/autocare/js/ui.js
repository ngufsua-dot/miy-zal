/* Спільні елементи інтерфейсу: іконки, нижні панелі, тости, підтвердження, поля форм. */
'use strict';
var A = window.A || (window.A = {});

(function () {
  A.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };

  var P = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-8 8-3-3 6.3-6.3"/><path d="M14.7 6.3L13 4.5a4 4 0 0 0-5.6 5.6L9 11.7 3 17.7V21h3.3l6-6"/>',
    wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2M7 6V4.5A1.5 1.5 0 0 1 8.5 3h9A1.5 1.5 0 0 1 19 4.5V6"/>',
    car: '<path d="M5 17h14M5 17a2 2 0 1 1-4 0v-4l2.5-6A2 2 0 0 1 5.4 6h13.2a2 2 0 0 1 1.9 1l2.5 6v4a2 2 0 1 1-4 0"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M3 12h18"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    chevDown: '<path d="M6 9l6 6 6-6"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    gauge: '<path d="M12 14l4-4"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M16 6l-4-4-4 4M12 2v13"/>',
    down: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/>',
    up: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    clip: '<path d="M21.4 11.1l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
    swap: '<path d="M16 3l4 4-4 4M20 7H4M8 21l-4-4 4-4M4 17h16"/>',
    print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'
  };
  A.icon = function (name, cls) { return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[name] || '') + '</svg>'; };

  A.badge = function (emoji, color, size) {
    return '<span class="bdg' + (size ? ' ' + size : '') + '" style="--c:' + color + '">' + emoji + '</span>';
  };
  A.statusDot = function (s) { return '<span class="dot ' + A.STATUS[s].c + '"></span>'; };

  // ---------- Тост ----------
  var toastT;
  A.toast = function (msg, action) {
    var el = document.getElementById('toast');
    el.innerHTML = '<span>' + A.esc(msg) + '</span>' + (action ? '<button type="button" class="link">' + A.esc(action.label) + '</button>' : '');
    el.hidden = false;
    if (action) el.querySelector('button').onclick = function () { el.hidden = true; action.fn(); };
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.hidden = true; }, action ? 5000 : 2600);
  };

  // ---------- Нижня панель (sheet) ----------
  var stack = [];
  A.sheet = function (opts) {
    var root = document.getElementById('sheets');
    var wrap = document.createElement('div');
    wrap.className = 'sheet-wrap';
    wrap.innerHTML = '<div class="sheet-bg"></div><div class="sheet' + (opts.full ? ' full' : '') + '" role="dialog" aria-modal="true" aria-label="' + A.esc(opts.title || '') + '">' +
      '<div class="sheet-head"><button type="button" class="link sh-cancel">' + A.esc(opts.cancel || 'Скасувати') + '</button><b>' + A.esc(opts.title || '') + '</b>' +
      (opts.save ? '<button type="button" class="link strong sh-save">' + A.esc(opts.save) + '</button>' : '<span class="sh-gap"></span>') + '</div>' +
      '<div class="sheet-body">' + (opts.body || '') + '</div></div>';
    root.appendChild(wrap);
    document.body.classList.add('locked');
    var api = {
      el: wrap.querySelector('.sheet-body'),
      close: function () {
        wrap.classList.remove('open');
        setTimeout(function () { wrap.remove(); }, 220);
        stack.splice(stack.indexOf(api), 1);
        if (!stack.length) document.body.classList.remove('locked');
        if (opts.onClose) opts.onClose();
      }
    };
    stack.push(api);
    wrap.querySelector('.sheet-bg').onclick = api.close;
    wrap.querySelector('.sh-cancel').onclick = api.close;
    if (opts.save) wrap.querySelector('.sh-save').onclick = function () { if (opts.onSave(api) !== false) api.close(); };
    requestAnimationFrame(function () { wrap.classList.add('open'); });
    if (opts.onOpen) opts.onOpen(api);
    var onCat = api.el.querySelector('.cat-grid .cat.on');
    if (onCat) { var g = onCat.parentNode; g.scrollLeft = Math.max(0, onCat.offsetLeft - g.clientWidth / 2 + onCat.clientWidth / 2); }
    return api;
  };
  A.closeTopSheet = function () { if (stack.length) { stack[stack.length - 1].close(); return true; } return false; };

  /* Підтвердження: кнопки внизу екрана, як в iOS. */
  A.confirm = function (title, text, okLabel, danger) {
    return new Promise(function (res) {
      var root = document.getElementById('sheets'), wrap = document.createElement('div');
      wrap.className = 'sheet-wrap';
      wrap.innerHTML = '<div class="sheet-bg"></div><div class="actsheet"><div class="act-group"><div class="act-title"><b>' + A.esc(title) + '</b>' + (text ? '<span>' + A.esc(text) + '</span>' : '') + '</div>' +
        '<button type="button" class="act-btn ' + (danger ? 'danger-text' : '') + '" data-v="1">' + A.esc(okLabel || 'Так') + '</button></div>' +
        '<div class="act-group"><button type="button" class="act-btn strong" data-v="0">Скасувати</button></div></div>';
      root.appendChild(wrap);
      requestAnimationFrame(function () { wrap.classList.add('open'); });
      function done(v) { wrap.classList.remove('open'); setTimeout(function () { wrap.remove(); }, 200); res(v); }
      wrap.querySelector('.sheet-bg').onclick = function () { done(false); };
      wrap.querySelectorAll('.act-btn').forEach(function (b) { b.onclick = function () { done(b.dataset.v === '1'); }; });
    });
  };
  /* Меню дій. items: [{label, danger, fn}] */
  A.actions = function (title, items) {
    var root = document.getElementById('sheets'), wrap = document.createElement('div');
    wrap.className = 'sheet-wrap';
    wrap.innerHTML = '<div class="sheet-bg"></div><div class="actsheet"><div class="act-group">' + (title ? '<div class="act-title"><b>' + A.esc(title) + '</b></div>' : '') +
      items.map(function (it, i) { return '<button type="button" class="act-btn ' + (it.danger ? 'danger-text' : '') + '" data-i="' + i + '">' + A.esc(it.label) + '</button>'; }).join('') +
      '</div><div class="act-group"><button type="button" class="act-btn strong" data-i="-1">Скасувати</button></div></div>';
    root.appendChild(wrap);
    requestAnimationFrame(function () { wrap.classList.add('open'); });
    function done(i) { wrap.classList.remove('open'); setTimeout(function () { wrap.remove(); }, 200); if (i >= 0) items[i].fn(); }
    wrap.querySelector('.sheet-bg').onclick = function () { done(-1); };
    wrap.querySelectorAll('.act-btn').forEach(function (b) { b.onclick = function () { done(+b.dataset.i); }; });
  };

  // ---------- Поля форм ----------
  A.f = {
    text: function (name, label, val, ph, extra) {
      return '<label class="fld"><span>' + label + '</span><input name="' + name + '" value="' + A.esc(val == null ? '' : val) + '" placeholder="' + A.esc(ph || '') + '" ' + (extra || '') + '></label>';
    },
    num: function (name, label, val, unit, extra) {
      return '<label class="fld"><span>' + label + '</span><div class="unit-in"><input name="' + name + '" type="number" inputmode="decimal" step="any" min="0" value="' + (val == null || val === '' ? '' : A.esc(val)) + '" ' + (extra || '') + '>' + (unit ? '<i>' + A.esc(unit) + '</i>' : '') + '</div></label>';
    },
    date: function (name, label, val, extra) {
      return '<label class="fld"><span>' + label + '</span><input name="' + name + '" type="date" value="' + A.esc(val || '') + '" ' + (extra || '') + '></label>';
    },
    area: function (name, label, val, ph) {
      return '<label class="fld"><span>' + label + '</span><textarea name="' + name + '" rows="3" placeholder="' + A.esc(ph || '') + '">' + A.esc(val || '') + '</textarea></label>';
    },
    select: function (name, label, val, opts) {
      return '<label class="fld"><span>' + label + '</span><select name="' + name + '">' + opts.map(function (o) {
        return '<option value="' + A.esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + A.esc(o[1]) + '</option>';
      }).join('') + '</select></label>';
    },
    toggle: function (name, label, on, hint) {
      return '<label class="tgl"><span><b>' + label + '</b>' + (hint ? '<small>' + hint + '</small>' : '') + '</span><input type="checkbox" name="' + name + '"' + (on ? ' checked' : '') + '><i></i></label>';
    },
    seg: function (name, val, opts) {
      return '<div class="seg" data-name="' + name + '">' + opts.map(function (o) {
        return '<button type="button" data-v="' + A.esc(o[0]) + '" class="' + (String(o[0]) === String(val) ? 'on' : '') + '">' + A.esc(o[1]) + '</button>';
      }).join('') + '</div>';
    }
  };
  A.formData = function (root) {
    var o = {};
    root.querySelectorAll('input[name],select[name],textarea[name]').forEach(function (el) {
      if (el.type === 'checkbox') o[el.name] = el.checked;
      else if (el.type === 'number') o[el.name] = el.value === '' ? null : +String(el.value).replace(',', '.');
      else o[el.name] = el.value.trim();
    });
    return o;
  };
  /* Сегментовані перемикачі всередині елемента. */
  A.bindSeg = function (root, cb) {
    root.querySelectorAll('.seg').forEach(function (seg) {
      seg.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        seg.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
        seg.dataset.value = b.dataset.v;
        if (cb) cb(seg.dataset.name, b.dataset.v);
      });
    });
  };
  A.segVal = function (root, name) {
    var b = root.querySelector('.seg[data-name="' + name + '"] button.on');
    return b ? b.dataset.v : null;
  };
  A.invalid = function (root, name, msg) {
    var el = root.querySelector('[name="' + name + '"]');
    if (el) { el.closest('.fld').classList.add('bad'); el.focus(); }
    A.toast(msg);
    return false;
  };

  // ---------- Вкладення ----------
  A.filesEditor = function (files) {
    return '<div class="files-ed"><div class="thumbs">' + files.map(A.thumb).join('') + '</div>' +
      '<label class="btn sm ghost">' + A.icon('clip') + 'Додати фото або PDF<input type="file" accept="image/*,application/pdf" multiple hidden></label></div>';
  };
  A.thumb = function (f) {
    return '<div class="thumb" data-file="' + f.id + '">' + (f.kind === 'pdf' ? '<span class="pdf">PDF</span>' : '<img alt="" data-img="' + f.id + '">') +
      '<small>' + A.esc(f.name) + '</small><button type="button" class="thumb-x" aria-label="Видалити">' + A.icon('x') + '</button></div>';
  };
  A.loadThumbs = function (root) {
    root.querySelectorAll('img[data-img]').forEach(function (img) {
      A.fileUrl(img.dataset.img).then(function (u) { if (u) img.src = u; });
    });
  };
  /* Прив'язує редактор вкладень; повертає функцію, що віддає поточний список. */
  A.bindFiles = function (root, files) {
    files = files.slice();
    var box = root.querySelector('.files-ed');
    if (!box) return function () { return files; };
    var thumbs = box.querySelector('.thumbs');
    A.loadThumbs(thumbs);
    box.querySelector('input[type=file]').addEventListener('change', function (e) {
      var inp = e.target;
      A.addFiles(inp.files).then(function (added) {
        files = files.concat(added);
        thumbs.insertAdjacentHTML('beforeend', added.map(A.thumb).join(''));
        A.loadThumbs(thumbs);
        inp.value = '';
      });
    });
    thumbs.addEventListener('click', function (e) {
      var t = e.target.closest('.thumb');
      if (!t) return;
      if (e.target.closest('.thumb-x')) {
        files = files.filter(function (f) { return f.id !== t.dataset.file; });
        t.remove();
      } else A.openFile(t.dataset.file);
    });
    return function () { return files; };
  };
  A.openFile = function (id) {
    A.getFile(id).then(function (b) {
      if (!b) return A.toast('Файл не знайдено');
      var u = URL.createObjectURL(b);
      if (/^image\//.test(b.type)) {
        var s = A.sheet({ title: 'Перегляд', cancel: 'Закрити', full: true, body: '<div class="viewer"><img src="' + u + '" alt=""></div>', onClose: function () { URL.revokeObjectURL(u); } });
        return s;
      }
      var w = window.open(u, '_blank');
      if (!w) location.href = u;
    });
  };

  /* Поділитися файлом (iOS: меню «Поділитися» → Файли, Пошта, Друк…), або завантажити. */
  A.shareFile = function (blob, name, title) {
    var file;
    try { file = new File([blob], name, { type: blob.type }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      return navigator.share({ files: [file], title: title || name }).catch(function (e) { if (e && e.name !== 'AbortError') download(); });
    }
    download();
    function download() {
      var u = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
    }
    return Promise.resolve();
  };

  A.empty = function (emoji, title, text, btn) {
    return '<div class="empty"><div class="empty-ic">' + emoji + '</div><b>' + A.esc(title) + '</b>' + (text ? '<p>' + A.esc(text) + '</p>' : '') + (btn || '') + '</div>';
  };
})();
