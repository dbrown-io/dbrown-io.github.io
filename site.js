// Shared by every page: the bar's tone, arrivals on scroll, the bend in the
// glass. The page is complete without it.
(function () {
  var all = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bar = all('.bar .dock, .bar .dock > *');

  // Which parts of the bar are over white. Each piece looks at what is behind
  // its own middle, read fresh every time: on a phone the browser's bars slide
  // in and out and the notch pushes things down, so no height can be assumed.
  var dark = [], due = 0;
  function look() {
    due = 0;
    // Pulled past an end, the page moves but the bar does not. Undo the pull.
    var room = document.documentElement.scrollHeight - window.innerHeight, y = window.scrollY;
    var pull = y < 0 ? -y : y > room && room > 0 ? room - y : 0;
    var spots = bar.map(function (b) { var r = b.getBoundingClientRect(); return r.top + r.height / 2 + pull; });
    var under = dark.map(function (d) { return d.getBoundingClientRect(); });
    bar.forEach(function (b, n) {
      var p = spots[n];
      b.classList.toggle('on-light', !under.some(function (r) { return r.top <= p && r.bottom > p && r.right > r.left; }));
    });
  }
  function soon() { if (!due) due = requestAnimationFrame(look); }
  function tone() {
    dark = all('[data-dark], .tile.dark').filter(function (d) { return !d.closest('.leaving'); });
    look();
  }
  tone();
  document.addEventListener('page:show', tone);
  window.addEventListener('scroll', soon, { passive: true });
  ['resize', 'orientationchange', 'pageshow'].forEach(function (e) { window.addEventListener(e, soon); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', soon);

  /* ------------------------------------------------ arrivals on scroll */
  if (!reduced) {
    var io = new IntersectionObserver(function (es) {
      var k = 0;
      es.forEach(function (e) {
        if (!e.isIntersecting) { if (e.boundingClientRect.top > 0) e.target.classList.add('wait'); return; }
        e.target.style.setProperty('--d', k++ * 0.08 + 's');
        e.target.classList.remove('wait');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -9% 0px' });
    all('.rise').forEach(function (el) { io.observe(el); });
    // The colour in a photo comes up once the photo is properly on screen.
    var hue = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove('grey'); hue.unobserve(e.target); } });
    }, { threshold: 0.2 });
    var wash = function () { all('main img[src*="/pop/"]').forEach(function (i) { if (i.closest('.photo-grid, .by')) return; i.classList.add('grey'); hue.observe(i); }); };
    wash();
    // A page swapped in by pages.js, for the first time.
    document.addEventListener('page:show', function (e) { if (!e.detail.fresh) return; all('main .rise').forEach(function (el) { io.observe(el); }); wash(); });
    // iOS Safari only applies :active once the page listens for touches.
    document.addEventListener('touchstart', function () {}, { passive: true });
  }

  /* ------------------------------------------------ the bend in the glass */
  // Chromium alone runs an SVG filter on a backdrop; everyone else keeps the
  // frosted version in styles.css. Built once the page is idle.
  var brands = navigator.userAgentData && navigator.userAgentData.brands;
  // A map of which way each pixel near the rim is pushed: red is sideways,
  // green is up and down, mid grey is not at all.
  function edgeMap(w, h, r, bevel) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var g = c.getContext('2d'), d = g.createImageData(w, h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var px = x + 0.5 - w / 2, py = y + 0.5 - h / 2;
      var qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r;
      var ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy);
      var inside = r - len - Math.min(Math.max(qx, qy), 0);
      var k = Math.pow(1 - Math.min(1, Math.max(0, inside / bevel)), 2.2);
      var nx = len ? ox / len : qx > qy ? 1 : 0, ny = len ? oy / len : qx > qy ? 0 : 1;
      var i = (y * w + x) * 4;
      d.data[i] = 128 - Math.sign(px) * nx * k * 127;
      d.data[i + 1] = 128 - Math.sign(py) * ny * k * 127;
      d.data[i + 2] = 128; d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    return c.toDataURL();
  }

  var NS = 'http://www.w3.org/2000/svg', defs;
  function bend(el, n) {
    var w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    var r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
    var id = 'lens-' + n, old = document.getElementById(id);
    if (old) old.remove();
    var f = document.createElementNS(NS, 'filter');
    [['id', id], ['x', 0], ['y', 0], ['width', w], ['height', h], ['filterUnits', 'userSpaceOnUse'], ['color-interpolation-filters', 'sRGB']].forEach(function (a) { f.setAttribute(a[0], a[1]); });
    f.innerHTML = '<feImage href="' + edgeMap(w, h, r, Math.min(26, h / 2)) + '" x="0" y="0" width="' + w + '" height="' + h + '" result="m"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="m" scale="58" xChannelSelector="R" yChannelSelector="G"/>';
    defs.appendChild(f);
    el.style.setProperty('--lens', 'url(#' + id + ')');
    el.classList.add('refracts');
  }
  if (brands && brands.some(function (b) { return b.brand === 'Chromium'; })) {
    (window.requestIdleCallback || setTimeout)(function () {
      var svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.cssText = 'position:absolute;width:0;height:0';
      defs = svg.appendChild(document.createElementNS(NS, 'defs'));
      document.body.appendChild(svg);
      bar.forEach(bend);
    }, { timeout: 2500 });
  }

  // The hand of screenshots: whichever card the pointer is over sideways is
  // drawn. Going by columns, not by the card itself, so a card that has just
  // moved up does not slip out from under the pointer.
  function draw(fan, x) {
    var cards = [].slice.call(fan.children), box = fan.getBoundingClientRect(), pick = null;
    if (x !== null) {
      var w = cards[0].offsetWidth, first = (box.width - w) / 2 + cards[0].offsetWidth * -1.5 * parseFloat(getComputedStyle(fan).getPropertyValue('--gap'));
      var gap = w * parseFloat(getComputedStyle(fan).getPropertyValue('--gap'));
      pick = Math.max(0, Math.min(cards.length - 1, Math.floor((x - box.left - first - (w - gap) / 2) / gap)));
    }
    cards.forEach(function (c, i) { c.classList.toggle('drawn', i === pick); });
  }
  var held = null;
  function over(e) {
    var fan = e.target.closest && e.target.closest('.fan');
    if (held && held !== fan) draw(held, null);
    held = fan;
    if (fan) draw(fan, e.clientX);
  }
  document.addEventListener('pointermove', over, { passive: true });
  document.addEventListener('pointerdown', over, { passive: true });
  // A tap on the cards draws one. The rest of the tile is still the link.
  window.addEventListener('click', function (e) {
    if (e.pointerType === 'touch' && e.target.closest('.fan')) { e.preventDefault(); e.stopPropagation(); }
  }, true);
})();
