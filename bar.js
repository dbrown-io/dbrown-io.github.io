// The bar follows what is under it. It is one sheet of blurred glass with two
// skins on it, a dark one with white letters and a light one with black. Each
// is masked to the outline of what is behind it at that moment, with a soft
// edge, so one melts into the other as the page slides under. The real links stay on top, unseen, so clicks,
// focus and screen readers never meet the copies.
(function () {
  var dock = document.querySelector('.bar .dock');
  if (!dock || !window.CSS || !CSS.supports('mask-composite', 'subtract')) return;
  // GAP closes the thin space between two tiles, which would otherwise be drawn
  // through the words like a strike. SOFT is how far an edge fades either side:
  // wide for the glass, tighter for the words so they can be read all the way.
  var GAP = 10, SOFT = 12, WORDS = 6;
  var wide = window.matchMedia('(min-width: 821px), (min-width: 600px) and (max-height: 500px)'), pieces = [], dark = [], due = 0, until = 0;

  function skin(piece, lit) {
    var p = document.createElement('div');
    p.className = piece.className.replace(/\b(glass|refracts|split|on-light|active)\b/g, '') + ' pane' + (lit ? ' on-light' : '');
    p.setAttribute('aria-hidden', 'true'); p.inert = true;
    var from = [piece], to = [p];
    (function copy(a, b) {
      [].forEach.call(a.childNodes, function (n) {
        if (n.classList && n.classList.contains('pane')) return;
        var c = n.cloneNode(false); b.append(c);
        if (n.nodeType !== 1) return;
        c.classList.remove('glass', 'refracts'); c.removeAttribute('href'); c.removeAttribute('aria-current');
        from.push(n); to.push(c); copy(n, c);
      });
    })(piece, p);
    var tint = document.createElement('div');
    tint.className = 'pane tint' + (lit ? ' on-light' : ''); tint.setAttribute('aria-hidden', 'true');
    return { el: p, tint: tint, from: from, to: to };
  }
  // The highlight and the current page belong to pages.js; the copies follow.
  function follow() {
    pieces.forEach(function (o) {
      o.skins.forEach(function (s) {
        s.from.forEach(function (a, i) {
          if (a.tagName === 'A') s.to[i].classList.toggle('active', a.classList.contains('active') && !a.closest('.lens'));
          if (a.classList.contains('lens')) s.to[i].style.cssText = a.style.cssText;
        });
      });
    });
  }
  var watch = new MutationObserver(follow);
  function build() {
    watch.disconnect();
    pieces.forEach(function (o) { o.skins.forEach(function (s) { s.el.remove(); s.tint.remove(); }); o.el.classList.remove('split'); });
    pieces = (wide.matches ? [dock] : [].filter.call(dock.children, function (c) { return !c.classList.contains('lens'); })).map(function (el) {
      return { el: el, skins: [skin(el, false), skin(el, true)] };
    });
    pieces.forEach(function (o) { o.skins.forEach(function (s) { o.el.append(s.tint); }); o.skins.forEach(function (s) { o.el.append(s.el); }); o.el.classList.add('split'); o.el.classList.remove('on-light'); });
    follow(); soon();
    // Only the originals: a copy that woke this would set it off again for ever.
    pieces.forEach(function (o) { o.skins[0].from.forEach(function (a) { if (a !== o.el || a.tagName === 'A') watch.observe(a, { attributes: true, attributeFilter: ['class', 'style'] }); }); });
  }

  // A dark shape with soft edges, as mask layers: a middle, four sides and four
  // corners that meet. Only the ones that touch the piece are kept.
  function fade(kind, from, to) {
    var at = function (k) { return (from + (to - from) * k).toFixed(1) + 'px'; };
    return kind + ', #000 ' + at(0) + ', rgba(0,0,0,.84) ' + at(0.25) + ', rgba(0,0,0,.5) ' + at(0.5) + ', rgba(0,0,0,.16) ' + at(0.75) + ', transparent ' + at(1) + ')';
  }
  function layers(d, w, h, soft) {
    var c = Math.round(Math.max(soft, Math.min(d.c, (d.r - d.x) / 2, (d.b - d.y) / 2))), t = c + soft, k = c - soft, out = [];
    var x = Math.round(d.x) - soft, y = Math.round(d.y) - soft, r = Math.round(d.r) + soft, b = Math.round(d.b) + soft;
    function add(image, l, u, wide, tall) {
      if (wide > 0 && tall > 0 && l < w && u < h && l + wide > 0 && u + tall > 0) out.push(image + ' ' + l + 'px ' + u + 'px / ' + wide + 'px ' + tall + 'px no-repeat');
    }
    var iw = r - x - 2 * t, ih = b - y - 2 * t;
    add('linear-gradient(#000, #000)', x + t, y + t, iw, ih);
    add(fade('linear-gradient(to top', k, t), x + t, y, iw, t);
    add(fade('linear-gradient(to bottom', k, t), x + t, b - t, iw, t);
    add(fade('linear-gradient(to left', k, t), x, y + t, t, ih);
    add(fade('linear-gradient(to right', k, t), r - t, y + t, t, ih);
    [['100% 100%', x, y], ['0 100%', r - t, y], ['100% 0', x, b - t], ['0 0', r - t, b - t]].forEach(function (q) { add(fade('radial-gradient(circle at ' + q[0], k, t), q[1], q[2], t, t); });
    return out;
  }
  // The masks for the dark skin and the light one, which is everything else.
  function masks(w, h, under, soft) {
    var all = under.some(function (d) { var c = d.c * 0.3 + soft; return d.x <= -c && d.y <= -c && d.r >= w + c && d.b >= h + c || d.x <= -d.c - soft && d.r >= w + d.c + soft && d.y <= -soft && d.b >= h + soft; });
    if (all) return ['all', 'none'];
    var l = under.reduce(function (o, d) { return o.concat(layers(d, w, h, soft)); }, []);
    if (!l.length) return ['none', 'all'];
    return [l.join(', '), 'linear-gradient(#000, #000), ' + l.join(', ')];
  }
  function wear(el, mask, minus) {
    if (el.mask === mask) return;
    el.mask = mask;
    var on = mask !== 'none' && mask !== 'all';
    el.style.visibility = mask === 'none' ? 'hidden' : '';
    el.style.mask = on ? mask : '';
    el.style.maskComposite = on && minus ? 'subtract, add' + ', add'.repeat(mask.split('no-repeat').length) : '';
  }
  function look(now) {
    due = 0;
    // Pulled past an end, the page moves but the bar does not. Undo the pull.
    var room = document.documentElement.scrollHeight - window.innerHeight, y = window.scrollY;
    var pull = y < 0 ? -y : y > room && room > 0 ? room - y : 0;
    var under = dark.map(function (d) { var r = d.el.getBoundingClientRect(); return { x: r.left - GAP, y: r.top - pull - GAP, r: r.right + GAP, b: r.bottom - pull + GAP, c: d.c && d.c + GAP, off: r.width < 1 }; });
    var cuts = pieces.map(function (o) {
      var b = o.el.getBoundingClientRect();
      var w = Math.ceil(b.width), h = Math.ceil(b.height);
      var near = under.filter(function (d) { return !d.off && d.r > b.left - SOFT && d.x < b.right + SOFT && d.b > b.top - SOFT && d.y < b.bottom + SOFT; })
        .map(function (d) { return { x: d.x - b.left, y: d.y - b.top, r: d.r - b.left, b: d.b - b.top, c: d.c }; });
      return [masks(w, h, near, SOFT), masks(w, h, near, WORDS)];
    });
    pieces.forEach(function (o, i) { o.skins.forEach(function (s, k) { wear(s.tint, cuts[i][0][k], k); wear(s.el, cuts[i][1][k], k); }); });
    // Tiles are still arriving for a moment after a scroll stops.
    if (now < until) due = requestAnimationFrame(look);
  }
  function soon() { until = performance.now() + 1100; if (!due) due = requestAnimationFrame(look); }
  function tone() {
    dark = [].filter.call(document.querySelectorAll('[data-dark], .tile.dark'), function (d) { return !d.closest('.leaving'); })
      .map(function (d) { return { el: d, c: parseFloat(getComputedStyle(d).borderTopLeftRadius) || 0 }; });
    soon();
  }
  tone(); build();
  wide.addEventListener('change', build);
  document.addEventListener('page:show', tone);
  window.addEventListener('scroll', soon, { passive: true });
  ['resize', 'orientationchange', 'pageshow', 'load'].forEach(function (e) { window.addEventListener(e, soon); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', soon);
})();
