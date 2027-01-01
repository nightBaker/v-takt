// Управление игрой стрелками пульта телевизора.
// Стрелки переводят фокус на ближайшую кнопку, OK нажимает её.
(function () {
  var SEL = 'button,a[href],input,select,textarea,summary,[role="button"],[tabindex]';
  var marked = null;
  var old = '';

  function collect(root, out) {
    var all = root.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      var n = all[i];
      if (n.shadowRoot) collect(n.shadowRoot, out);
      if (n.matches(SEL) && !n.disabled && n.tabIndex >= 0 && n.type !== 'hidden') {
        var b = boxOf(n);
        if (b) out.push({ el: n, box: b });
      }
    }
    return out;
  }

  // Переключатели часто спрятаны, а видна их подпись
  function face(n) {
    return (n.type === 'radio' || n.type === 'checkbox') && n.labels && n.labels[0] || n;
  }

  function boxOf(n) {
    var f = face(n);
    var r = f.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return null;
    for (var p = f; p; p = p.parentElement || (p.getRootNode().host || null)) {
      var s = getComputedStyle(p);
      if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return null;
    }
    return r;
  }

  function active() {
    var a = document.activeElement;
    while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
    return a;
  }

  function mark(n) {
    if (marked) marked.style.outline = old;
    marked = face(n);
    old = marked.style.outline;
    marked.style.outline = '5px solid #ffd91a';
  }

  function nearest(items, from, key) {
    var best = null;
    var score = Infinity;
    var x = (from.left + from.right) / 2;
    var y = (from.top + from.bottom) / 2;
    items.forEach(function (it) {
      var b = it.box;
      var dx = (b.left + b.right) / 2 - x;
      var dy = (b.top + b.bottom) / 2 - y;
      var ahead = key === 37 ? -dx : key === 39 ? dx : key === 38 ? -dy : dy;
      if (ahead < 4) return;
      // Расстояние вбок считаем между краями, чтобы широкие кнопки не проигрывали
      var side = key === 37 || key === 39
        ? Math.max(0, b.top - from.bottom, from.top - b.bottom)
        : Math.max(0, b.left - from.right, from.left - b.right);
      var s = ahead + side * 4;
      if (s < score) { score = s; best = it.el; }
    });
    return best;
  }

  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    var k = e.keyCode;
    var cur = active();
    var type = cur && cur.tagName === 'INPUT' ? cur.type : '';

    if (k === 13 && (type === 'radio' || type === 'checkbox')) { cur.click(); return; }
    if (k < 37 || k > 40) return;
    if ((k === 37 || k === 39) && (type === 'text' || type === 'number' || type === 'range')) return;

    var items = collect(document, []);
    if (!items.length) return;
    var here = items.filter(function (it) { return it.el === cur; })[0];
    var next = here
      ? nearest(items.filter(function (it) { return it.el !== cur; }), here.box, k)
      : (items.filter(function (it) { return /primary/.test(it.el.className); })[0] || items[0]).el;
    e.preventDefault();
    e.stopPropagation();
    if (!next) return;
    next.focus();
    mark(next);
    if (face(next).scrollIntoView) face(next).scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, true);
})();
