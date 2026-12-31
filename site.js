// Shared by every page: arrivals on scroll, the bend in the
// glass. The page is complete without it.
(function () {
  var all = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bar = all('.bar .dock, .bar .dock > *');

  /* ------------------------------------------- what passes under the bars */
  // The colour behind the clock on an iPhone is the page's own, dark or pale. It
  // goes black at the very end, where the page finishes on a dark footer.
  var root = document.documentElement, haze, up, down, until = 0, on = false;
  var REACH = 440, INSIDE = 70;
  // Safari on an iPhone cuts anything pinned off at the clock, however far up
  // it is put. Only the page shows behind it, so there they are part of it.
  if (window.CSS && CSS.supports('-webkit-touch-callout', 'none')) {
    haze = document.createElement('div'); up = document.createElement('i'); down = document.createElement('i');
    haze.className = 'haze'; haze.setAttribute('aria-hidden', 'true'); haze.append(up, down);
    document.body.append(haze); root.classList.add('hazy');
  }
  var place = function () {
    if (!haze) return;
    up.style.transform = 'translateY(' + (scrollY + INSIDE - REACH) + 'px)';
    down.style.transform = 'translateY(' + (scrollY + innerHeight - INSIDE) + 'px)';
  };
  var shade = function () {
    var plain = document.body.classList.contains('dark');
    var boxes = plain ? [] : [].map.call(document.querySelectorAll('main [data-dark], main .dark, footer'), function (e) { return e.getBoundingClientRect(); }).filter(function (b) { return b.width > innerWidth * 0.6; });
    var dark = function (y) { return plain || boxes.some(function (b) { return b.top <= y && b.bottom > y; }); };
    var end = scrollY + innerHeight * 1.5 > root.scrollHeight;
    root.classList.toggle('pale', !(haze && end || dark(Math.max(haze ? -30 : 12, -scrollY))));
  };
  var step = function (now) { place(); shade(); on = now < until; if (on) requestAnimationFrame(step); };
  var follow = function () { until = performance.now() + 250; place(); if (!on) { on = true; requestAnimationFrame(step); } };
  ['scroll', 'resize'].forEach(function (e) { addEventListener(e, follow, { passive: true }); });
  document.addEventListener('page:ready', follow);
  // A page that has just come in is still settling, so look again once it has.
  document.addEventListener('page:show', function () { follow(); [500, 1100].forEach(function (t) { setTimeout(follow, t); }); });
  if (window.ResizeObserver) new ResizeObserver(follow).observe(document.body);
  follow();

  /* ------------------------------------------------ arrivals on scroll */
  if (!reduced) {
    var io = new IntersectionObserver(function (es) {
      var k = 0;
      es.forEach(function (e) {
        if (!e.isIntersecting) { if (e.boundingClientRect.top > 0) e.target.classList.add('wait'); return; }
        e.target.style.setProperty('--d', k++ * 0.04 + 's');
        e.target.classList.remove('wait');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px 4% 0px' });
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

  /* ------------------------------------------------ the emojis in the reviews */
  // An iPhone, iPad or Mac shows its own. Everywhere else these stand in, so they
  // look the same, and an older Windows, which has no peeking face, gets one.
  // Fluent Emoji by Microsoft, MIT, licence beside them.
  var EMOJI = {
    '\uD83D\uDE01': 'images/emoji/1f601.webp', '\uD83D\uDE0D': 'images/emoji/1f60d.webp',
    '\uD83D\uDE4F': 'images/emoji/1f64f.webp', '\uD83E\uDEE3': 'images/emoji/1fae3.webp',
    '\uD83E\uDD17': 'images/emoji/1f917.webp'
  };
  function emojis() {
    if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) return;
    all('main blockquote').forEach(function (q) {
      if (q.querySelector('.emoji')) return; // done already: its alt holds the same character
      var h = q.innerHTML, was = h;
      Object.keys(EMOJI).forEach(function (k) { h = h.split(k).join('<img class="emoji" src="' + EMOJI[k] + '" width="96" height="96" alt="' + k + '">'); });
      if (h !== was) q.innerHTML = h;
    });
  }
  emojis(); document.addEventListener('page:show', function (e) { if (e.detail.fresh) emojis(); });

  /* ------------------------------------------------ the bundles */
  // Cards that belong together wait as one messy pile and bounce out to their
  // places once they are properly on screen. A long group goes in several piles,
  // each of rows that can be seen at once. A card with nothing to overlap just
  // arrives. A pile is only tied again once it is back below the screen, so
  // nothing moves away while it is being read.
  var piles = [], LEAN = [-7, 5, -3, 8, -5, 3];
  function split(g, kids) {
    var most = innerHeight, rows = [], out = [], at = [];
    kids.forEach(function (k) {
      var b = k.getBoundingClientRect(), r = rows[rows.length - 1];
      if (!b.width) return;
      if (r && b.top < r.bottom - 4) { r.kids.push(k); r.bottom = Math.max(r.bottom, b.bottom); }
      else rows.push({ kids: [k], top: b.top, bottom: b.bottom });
    });
    if (g.closest('.wall')) return [kids];
    var tall = function (a, r) { return r.bottom - a[0].top; }, count = function (a) { return a.reduce(function (n, r) { return n + r.kids.length; }, 0); };
    rows.forEach(function (r) {
      if (at.length && tall(at, r) > most * (count(at) < 2 ? 1.9 : 1.05)) { out.push(at); at = []; }
      at.push(r);
    });
    var last = out[out.length - 1];
    if (last && count(at) === 1 && tall(last, at[0]) < most * 1.9) last.push(at[0]); else out.push(at);
    return out.filter(function (a) { return count(a) > 1; }).map(function (a) { return a.reduce(function (n, r) { return n.concat(r.kids); }, []); });
  }
  // Where the cards belong, not where they are drawn: a card on its way in is
  // somewhere else, and offsetTop does not count that.
  function box(p) {
    var o = p.ends[0].offsetParent.getBoundingClientRect(), l = 1e9, r = -1e9, t = 1e9, b = -1e9;
    p.ends.forEach(function (k) { l = Math.min(l, k.offsetLeft); r = Math.max(r, k.offsetLeft + k.offsetWidth); t = Math.min(t, k.offsetTop); b = Math.max(b, k.offsetTop + k.offsetHeight); });
    return { left: o.left + l, right: o.left + r, top: o.top + t, bottom: o.top + b };
  }
  function tie(p) {
    var mark = location.hash && document.getElementById(location.hash.slice(1));
    // A card that a link leads to stays put, or the page would land beside it.
    if (p.tied || root.classList.contains('still') || mark && p.kids.some(function (k) { return k.contains(mark); })) return;
    p.tied = true; clearTimeout(p.wait); lay(p);
  }
  // Again whenever a photo arrives late and moves things.
  function lay(p) {
    p.kids.forEach(function (k) { k.classList.remove('out', 'tied'); k.style.transition = k.style.translate = k.style.rotate = k.style.scale = 'none'; });
    // On the wall it is the pictures that make the pile. Their names come after.
    var wall = p.kids[0].closest('.wall'), far = wall ? 2.2 : 1;
    var own = p.kids.map(function (k) { return k.getBoundingClientRect(); }), B = box(p);
    var at = wall ? p.kids.map(function (k) { return k.querySelector('img, i').getBoundingClientRect(); }) : own;
    var x = (B.left + B.right) / 2, y = B.top + Math.min((B.bottom - B.top) / 2, innerHeight * 0.3);
    p.kids.forEach(function (k, i) {
      var b = at[i], o = own[i], set = { '--bx': Math.round(x - b.left - b.width / 2 + (i % 3 - 1) * 9 * far) + 'px', '--by': Math.round(y - b.top - b.height / 2 + (i % 2 ? 7 : -7) * far) + 'px', '--br': (LEAN[i % 6] * Math.min(1, 420 / b.width) * (wall ? 1.5 : 1)).toFixed(1) + 'deg', '--o': Math.round(b.left - o.left + b.width / 2) + 'px ' + Math.round(b.top - o.top + b.height / 2) + 'px', '--n': i };
      for (var n in set) k.style.setProperty(n, set[n]);
      k.classList.add('tied'); k.style.transition = k.style.translate = k.style.rotate = k.style.scale = '';
    });
  }
  function free(p, now) {
    if (!p.tied) return;
    p.tied = false; clearTimeout(p.wait);
    p.kids.forEach(function (k) { k.classList.toggle('out', !now); k.classList.remove('tied'); });
    // At once, without the ease a card has of its own, so it can be measured.
    if (now) { p.kids.forEach(function (k) { k.style.transition = 'none'; }); void p.ends[0].offsetWidth; p.kids.forEach(function (k) { getComputedStyle(k).translate; k.style.transition = ''; }); }
    if (!now) p.wait = setTimeout(function () { if (!p.tied) p.kids.forEach(function (k) { k.classList.remove('out'); }); }, 1000 + p.kids.length * 45);
  }
  function look() {
    piles.forEach(function (p) {
      if (!p.ends[0].isConnected || !p.ends[0].offsetParent || p.hold) return;
      var b = box(p), top = b.top, still = root.classList.contains('still');
      if (!p.tied) { if (top > innerHeight + 60) tie(p); }
      else if (still || top < innerHeight * (innerWidth > 820 && innerHeight > 500 ? 0.76 : 0.92)) free(p);
    });
  }
  // What is already in view when a page opens is shown as a pile for a moment.
  function deal(p) {
    tie(p); if (!p.tied) return;
    p.hold = true; setTimeout(function () { p.hold = false; look(); free(p); }, 420);
  }
  function bundle(e) {
    ['.wall ul', '.bento', '.said', '.records', '.projects', '.posts.duo'].forEach(function (q) {
      all('main ' + q).forEach(function (g) {
        if (g.piled) { if (e && g.closest('.wall') && scrollY < 40) g.piled.forEach(deal); return; }
        var kids = [].slice.call(g.children).filter(function (k) { return !k.matches('h2, h3, p'); });
        g.piled = split(g, kids).map(function (set) {
          set.forEach(function (k) {
            k.classList.add('kin');
            (k.matches('.rise') ? [k] : [].slice.call(k.querySelectorAll('.rise'))).forEach(function (r) { io.unobserve(r); r.classList.remove('rise', 'wait'); });
          });
          var p = { kids: set, ends: set, tied: false }, b = box(p);
          set.forEach(function (k) { k.addEventListener('focusin', function () { free(p); }); });
          if (b.top < innerHeight * 0.8 && b.bottom > 80) deal(p);
          return p;
        });
        piles = piles.concat(g.piled);
      });
    });
    look();
  }

  /* ------------------------------------------------ the six jobs */
  // They wait behind David, burst out into a ring round him, and as the page
  // moves on each one travels down and reshapes into its place in the row.
  // The row is where they really are: the ring is only drawn. On a phone there
  // is no room for a ring, so they go straight from behind him to the row.
  function jobs() {
    var c = document.querySelector('main .crew'), u = document.querySelector('main .jobs-list .six');
    if (!c || !u || c.classList.contains('staged')) return;
    var ring = c.querySelector('.crew-ring'), me = c.querySelector('.me'), lis = [].slice.call(u.children);
    var A = [], B = [], drop = 0, m = 1, wide = false, tied = false, raf = 0, last = 0;
    var mix = function (a, b, k) { return a + (b - a) * k; }, soft = function (k) { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
    lis.forEach(function (li) { var t = li.firstElementChild; if (io) io.unobserve(t); t.classList.remove('rise', 'wait'); });
    c.classList.add('staged'); u.classList.add('pack');
    function parts(li) { return [li.querySelector('.toy'), li.querySelector('h3'), li.querySelector('small')]; }
    function measure() {
      if (!u.isConnected || !u.offsetWidth) return;
      wide = innerWidth > 820 && innerHeight > 500;
      var was = u.classList.contains('tied'); u.classList.remove('tied', 'loose'); u.classList.add('flat');
      lis.forEach(function (li) { li.style.height = ''; [li.firstElementChild].concat(parts(li)).forEach(function (e) { if (e) e.removeAttribute('style'); }); });
      var R = ring.getBoundingClientRect(), M = me.getBoundingClientRect();
      drop = u.getBoundingClientRect().top - R.top;
      lis.forEach(function (li, i) {
        var t = li.firstElementChild, b = t.getBoundingClientRect();
        var P = parts(li).map(function (e) { if (!e) return null; var q = e.getBoundingClientRect(); return { x: q.left - b.left, y: q.top - b.top, w: q.width, h: q.height }; });
        B[i] = { x: 0, y: 0, w: b.width, h: b.height, P: P };
        if (wide) {
          var w = (R.width * 0.64 - 56) / 2, h = (R.height - 28) / 3, flat = w > 300, tw = flat ? Math.min(w * 0.46, h * 1.2) : Math.min(w - 36, h * 0.72), th = tw * 0.72;
          var text = P[1].h + (P[2] ? P[2].h + 5 : 0), x = flat ? w * 0.46 + 26 : 18, y = flat ? (h - text) / 2 : h - text - 14;
          A[i] = { x: (i % 2 ? R.right - w : R.left) - b.left, y: R.top + Math.floor(i / 2) * (h + 14) - b.top, w: w, h: h, P: [
            { x: flat ? 12 + (w * 0.46 - tw) / 2 : (w - tw) / 2, y: flat ? (h - th) / 2 : 10, w: tw }, { x: x, y: y, w: P[1].w }, P[2] && { x: x, y: y + P[1].h + 5, w: P[2].w }] };
        } else A[i] = B[i];
        var a = A[i], cx = a.x + a.w / 2, cy = a.y + a.h / 2, s = li.style;
        s.transformOrigin = cx + 'px ' + cy + 'px';
        s.setProperty('--bx', Math.round(M.left + M.width / 2 - b.left - cx + (i % 3 - 1) * 9) + 'px');
        s.setProperty('--by', Math.round(M.top + M.height / 2 - b.top - cy + (i % 2 ? 7 : -7)) + 'px');
        s.setProperty('--br', [-7, 5, -3, 8, -5, 3][i] + 'deg'); s.setProperty('--n', i);
      });
      u.classList.remove('flat'); if (was) u.classList.add('tied');
      m = goal(); draw();
    }
    // 0 is the ring, 1 is the row, and it follows the scroll in between.
    function goal() {
      if (!wide) return 1;
      var from = Math.max(110, (innerHeight - ring.offsetHeight) / 2), to = innerHeight * 0.5 - drop;
      return Math.min(1, Math.max(0, (from - ring.getBoundingClientRect().top) / Math.max(200, from - to)));
    }
    function draw() {
      if (!B.length) return;
      var still = m === 1;
      u.classList.toggle('loose', !still);
      lis.forEach(function (li, i) {
        var t = li.firstElementChild, P = parts(li);
        // Held open only while its card is away. Never otherwise: it would cut the card off.
        li.style.height = still ? '' : B[i].h + 'px';
        if (still) { [t].concat(P).forEach(function (e) { if (e) e.removeAttribute('style'); }); return; }
        var k = soft(m * 1.25 - i * 0.05), a = A[i], b = B[i], s = t.style;
        s.width = mix(a.w, b.w, k) + 'px'; s.height = mix(a.h, b.h, k) + 'px';
        s.translate = mix(a.x, b.x, k) + 'px ' + mix(a.y, b.y, k) + 'px';
        s.rotate = Math.sin(Math.PI * k) * (i % 2 ? 5 : -5) + 'deg';
        P.forEach(function (e, n) {
          if (!e) return;
          var p = a.P[n], q = b.P[n];
          e.style.width = mix(p.w, q.w, k) + 'px';
          e.style.translate = mix(p.x, q.x, k) + 'px ' + mix(p.y, q.y, k) + 'px';
        });
      });
    }
    function step(now) {
      raf = 0;
      var g = goal(), dt = Math.min(50, now - last) / 1000; last = now;
      m = Math.abs(g - m) < 0.002 ? g : g + (m - g) * Math.exp(-16 * dt);
      draw();
      if (m !== g) raf = requestAnimationFrame(step);
    }
    function look() {
      if (!u.isConnected || !u.offsetWidth) return;
      var b = ring.getBoundingClientRect(), stop = root.classList.contains('still');
      if (!tied && !stop && b.top > innerHeight + 60) { tied = true; u.classList.add('tied'); u.dispatchEvent(new Event('tied')); }
      else if (tied && (stop || b.top + Math.min(b.height / 2, innerHeight * 0.3) < innerHeight * (wide ? 0.98 : 0.86))) free();
      if (!raf && goal() !== m) { last = performance.now(); raf = requestAnimationFrame(step); }
    }
    function free() { if (!tied) return; tied = false; u.classList.remove('tied'); u.dispatchEvent(new Event('burst')); }
    u.addEventListener('focusin', free);
    addEventListener('scroll', look, { passive: true });
    addEventListener('resize', function () { measure(); look(); });
    // Safari gives a picture no room until it has arrived, so measure again then.
    u.addEventListener('load', function () { measure(); look(); }, true);
    // tiles.js swaps each picture for a live one, which needs placing too.
    new MutationObserver(draw).observe(u, { childList: true, subtree: true });
    document.addEventListener('page:show', function () { measure(); look(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); look(); });
    measure(); look();
  }
  if (!reduced) {
    bundle(); jobs(); document.addEventListener('page:show', function (e) { bundle(e); jobs(); });
    addEventListener('scroll', look, { passive: true }); document.addEventListener('motion', look);
    var due = 0;
    document.addEventListener('load', function () { if (!due) due = requestAnimationFrame(function () { due = 0; piles.forEach(function (p) { if (p.tied && !p.hold && p.ends[0].offsetParent) lay(p); }); look(); }); }, true);
    var wide = innerWidth;
    addEventListener('resize', function () { if (innerWidth === wide) return; wide = innerWidth; piles.forEach(function (p) { free(p, true); }); });
    // A link to a card further down has to find it in its place.
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href*="#"]'), t = a && a.pathname === location.pathname && a.hash && document.getElementById(a.hash.slice(1));
      if (t) piles.forEach(function (p) { if (p.kids.some(function (k) { return k.contains(t); })) free(p, true); });
    }, true);
  }

  // The stage lamps only swing while they can be seen.
  if (!reduced && window.IntersectionObserver) {
    var lamps = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('away', !e.isIntersecting); }); });
    var hang = function () { all('main .beams').forEach(function (b) { lamps.observe(b); }); };
    hang(); document.addEventListener('page:show', hang);
  }

  /* ------------------------------------------------ one owner at a time */
  // The line under the headline goes round the owners. It waits while it is
  // pointed at or focused, off screen, or if less movement is asked for. Each
  // one opens the whole review on Services, which lights up on arrival.
  if (!reduced) setInterval(function () {
    var v = document.querySelector('main .vouch'), b = v && v.getBoundingClientRect();
    if (!v || document.hidden || root.classList.contains('away') || root.classList.contains('still') || b.bottom < 0 || b.top > innerHeight || v.matches(':hover') && matchMedia('(hover: hover)').matches || v.contains(document.activeElement)) return;
    var a = v.querySelector('.on'), n = a.nextElementSibling || v.firstElementChild;
    n.classList.add('next'); void n.offsetWidth; n.classList.remove('next');
    a.classList.remove('on'); n.classList.add('on');
  }, 4500);
  // Clicking into another window stops everything too, even with the page still in
  // view. Coming back carries on. Scrolling it from outside wakes it for a while.
  var nap = 0;
  function away(on) {
    clearTimeout(nap);
    if (root.classList.contains('away') === on) return;
    root.classList.toggle('away', on); document.dispatchEvent(new Event('motion'));
  }
  addEventListener('blur', function () { away(true); });
  addEventListener('focus', function () { away(false); });
  ['pointerdown', 'touchstart', 'keydown', 'wheel'].forEach(function (e) {
    addEventListener(e, function () { away(false); if (!document.hasFocus()) nap = setTimeout(function () { away(true); }, 4000); }, { passive: true });
  });
  // One button stops all of it, on every page, until it is pressed again.
  function hold(on) {
    root.classList.toggle('still', on);
    all('.pause').forEach(function (p) { p.hidden = !document.querySelector('main .toys, main [data-toy], main .turntable, main .lab'); p.setAttribute('aria-pressed', on); });
    document.dispatchEvent(new Event('motion'));
  }
  if (!reduced) {
    // It is made here, since there is nothing to stop without scripts. It stays
    // in its corner on every page that has something moving by itself.
    var stop = document.createElement('button');
    stop.className = 'pause'; stop.type = 'button'; stop.hidden = true;
    stop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="bars" d="M8.5 6v12M15.5 6v12"/><path class="play" d="M8 5.5v13l11-6.5z"/></svg><span class="label">Pause animation</span>';
    document.body.append(stop);
    var kept = function () { try { return sessionStorage.getItem('still') === '1'; } catch (e) { return root.classList.contains('still'); } };
    hold(kept());
    // The first time the site is opened it swells into a bubble that says what it
    // is for, and shrinks back to the plain button ten seconds later.
    var told = false, open = 0;
    var shut = function () { if (!open) return; clearTimeout(open); open = 0; stop.classList.remove('open'); stop.classList.add('shut'); };
    var tell = function () {
      try { told = told || sessionStorage.getItem('told') === '1'; } catch (e) { /* private */ }
      if (told || stop.hidden || document.hidden || root.classList.contains('still')) return;
      var label = stop.querySelector('.label'), w = Math.ceil(label.offsetWidth) + 64, b = stop.getBoundingClientRect(), v = document.querySelector('main .vouch .on');
      // Not over the line from a dog owner, on a very short screen.
      if (v) { var o = v.getBoundingClientRect(); if (o.bottom > b.top && o.top < b.bottom && o.right > b.right - w) return; }
      told = true; try { sessionStorage.setItem('told', '1'); } catch (e) { /* private */ }
      stop.style.setProperty('--w', w + 'px'); stop.classList.add('open');
      open = setTimeout(shut, 10000);
    };
    setTimeout(tell, 900); document.addEventListener('visibilitychange', function () { setTimeout(tell, 900); });
    document.addEventListener('page:show', function () { hold(root.classList.contains('still')); setTimeout(tell, 600); });
    document.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('.pause')) return;
      shut();
      var on = !root.classList.contains('still'); hold(on);
      try { sessionStorage.setItem('still', on ? '1' : ''); } catch (x) { /* private */ }
    });
  }
  function light() {
    var f = location.hash && document.getElementById(location.hash.slice(1));
    if (!f || !f.matches('.said figure')) return;
    f.animate([{ boxShadow: '0 0 0 3px #000' }, { boxShadow: '0 0 0 3px #000', offset: .6 }, { boxShadow: '0 0 0 3px transparent' }], { duration: 2200, delay: reduced ? 0 : 500, fill: 'backwards' });
  }
  document.addEventListener('page:show', light); light();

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
