// Moving between pages without a reload. The other pages are fetched once this
// one is complete, a press swaps what is under the bar with a short cross
// fade, and pages already visited are kept as they were left. If any of it
// fails the link simply loads the page.
(function () {
  var version = (document.currentScript.src.match(/v=(\d+)/) || [])[1];
  var dock = document.querySelector('.bar .dock'), tabs = document.querySelector('.bar .tabs');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var saving = navigator.connection && navigator.connection.saveData;
  if (!dock || !window.fetch || !window.DOMParser || !Element.prototype.animate) return;
  var links = [].slice.call(dock.querySelectorAll('a:not(.ig)'));
  var file = function (u) { return u.pathname.split('/').pop() || 'index.html'; };
  var here = file(location);

  /* ------------------------------------------------------- the highlight */
  // A second copy of the bar, inverted, seen only through a pill-shaped window.
  // The window's two edges are separate springs with no bounce: the one in
  // front leads and the other catches up, so it stretches like a drop.
  function lens(host, own) {
    var el = document.createElement('div');
    el.className = host === dock ? 'dock lens' : 'lens';
    el.setAttribute('aria-hidden', 'true');
    [].forEach.call(host.children, function (c) { el.append(c.cloneNode(true)); });
    [].forEach.call(el.querySelectorAll('*'), function (c) { c.classList.remove('active', 'glass'); if (c.href) { c.removeAttribute('href'); c.removeAttribute('aria-current'); } });
    el.inert = true;
    host.append(el);
    host.classList.add('has-lens');
    var a = { l: 0, r: 0, s: 0, o: 1 }, v = { l: 0, r: 0, s: 0, o: 0 }, to = { l: 0, r: 0, s: 0, o: 1 }, raf = 0, last = 0, w = 0;
    function paint() {
      var i = 4 - a.s * 3, s = a.s * 3;
      el.style.clipPath = 'inset(' + i.toFixed(2) + 'px ' + (w - a.r - s).toFixed(2) + 'px ' + i.toFixed(2) + 'px ' + (a.l - s).toFixed(2) + 'px round 99px)';
      el.style.opacity = Math.max(0, Math.min(1, a.o)).toFixed(3);
    }
    function step(now) {
      raf = 0;
      var dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000)), ahead = to.l + to.r > a.l + a.r, still = true; last = now;
      ['l', 'r', 's', 'o'].forEach(function (k) {
        var f = k === 's' || k === 'o' ? 15 : (k === 'r') === ahead ? 20 : 12.5;
        // Critically damped, solved exactly, so it is as smooth at 30 frames a second as at 120.
        var x = a[k] - to[k], e = Math.exp(-f * dt), c = v[k] + f * x;
        a[k] = to[k] + (x + c * dt) * e; v[k] = (v[k] - c * f * dt) * e;
        if (Math.abs(a[k] - to[k]) > (k === 's' || k === 'o' ? 0.004 : 0.08) || Math.abs(v[k]) > 0.6) still = false;
      });
      if (still) ['l', 'r', 's', 'o'].forEach(function (k) { a[k] = to[k]; v[k] = 0; });
      // It swells while it travels and settles into its slot as it arrives.
      if (!pressed && to.s && Math.abs(a.l - to.l) + Math.abs(a.r - to.r) < 26) to.s = 0;
      paint();
      if (!still || to.s !== a.s) raf = requestAnimationFrame(step);
    }
    function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } }
    var pressed = false;
    var me = {
      own: own, host: host, el: el,
      box: function (link) { var h = host.getBoundingClientRect(), b = link.getBoundingClientRect(); return [b.left - h.left, b.right - h.left]; },
      move: function (link, now) {
        w = host.offsetWidth;
        if (!w) return;
        if (!link) { to.o = 0; if (now) { a.o = 0; paint(); } else wake(); return; }
        var b = me.box(link);
        // Coming back after being hidden, it opens where it is wanted.
        if (a.o < 0.02 && !now) { a.l = b[0] + 14; a.r = b[1] - 14; v.l = v.r = 0; }
        to.l = b[0]; to.r = b[1]; to.o = 1;
        if (now || reduced.matches) { ['l', 'r', 'o'].forEach(function (k) { a[k] = to[k]; v[k] = 0; }); a.s = to.s = 0; paint(); }
        else { if (Math.abs(to.l - a.l) > 4) to.s = 1; wake(); }
      },
      press: function (on) { pressed = on; to.s = on && !reduced.matches ? 1 : 0; wake(); },
      drag: function (x, width) { var max = w - 4; to.l = Math.max(4, Math.min(max - width, x - width / 2)); to.r = to.l + width; to.o = 1; to.s = 1; wake(); }
    };
    return me;
  }
  var wide = lens(dock, links), low = lens(tabs, links.filter(function (l) { return tabs.contains(l); }));
  var both = [wide, low];
  var linkFor = function (f) { return links.find(function (l) { return file(l) === f; }); };
  function mark(f, now) {
    var on = linkFor(f);
    links.forEach(function (l) {
      l.classList.toggle('active', l === on);
      if (l === on) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current');
    });
    both.forEach(function (b) { b.move(b.own.indexOf(on) < 0 ? null : on, now); });
  }
  mark(here, true);
  new ResizeObserver(function () { mark(here, true); }).observe(tabs);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { mark(here, true); });

  // Press and slide along the bar: the highlight stays under the finger, and
  // letting go opens the page it is over.
  var grip = null, slid = false;
  dock.addEventListener('dragstart', function (e) { e.preventDefault(); });
  dock.addEventListener('pointerdown', function (e) {
    var l = e.target.closest('a'); slid = false;
    if (e.button || !l || links.indexOf(l) < 0) return;
    var b = both.find(function (x) { return x.own.indexOf(l) >= 0 && getComputedStyle(x.el).display !== 'none'; });
    if (!b) return;
    grip = { id: e.pointerId, x: e.clientX, b: b, on: l };
    if (l.classList.contains('active')) b.press(true);
    grab(l);
  });
  window.addEventListener('pointermove', function (e) {
    if (!grip || e.pointerId !== grip.id) return;
    if (!slid && Math.abs(e.clientX - grip.x) < 9) return;
    slid = true;
    var x = e.clientX - grip.b.host.getBoundingClientRect().left, best = null, d = 1e9;
    grip.b.own.forEach(function (l) { var b = grip.b.box(l), k = Math.abs((b[0] + b[1]) / 2 - x); if (k < d) { d = k; best = l; } });
    if (best !== grip.on) { grip.on = best; grab(best); }
    grip.b.press(true);
    grip.b.drag(x, best.offsetWidth);
  });
  function letGo(e) {
    if (!grip || e.pointerId !== grip.id) return;
    var g = grip; grip = null;
    g.b.press(false);
    if (!slid) return;
    if (e.type === 'pointerup') open(new URL(g.on.href)); else mark(here);
  }
  window.addEventListener('pointerup', letGo);
  window.addEventListener('pointercancel', letGo);

  /* --------------------------------------------------------- the pages */
  var kept = {}, coming = {}, loaded = {}, turn = 0, cover = null;
  [].forEach.call(document.scripts, function (s) { if (s.src) loaded[s.getAttribute('src')] = true; });
  kept[here] = { main: document.querySelector('main'), title: document.title, dark: document.body.classList.contains('dark'), y: 0, scripts: [] };

  // Fetch a page once, and the pictures at the top of it.
  function get(f) {
    if (kept[f]) return Promise.resolve(kept[f]);
    return coming[f] || (coming[f] = fetch(f).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (t) {
      var d = new DOMParser().parseFromString(t, 'text/html'), main = d.querySelector('main');
      if (!main) throw new Error('no page');
      var p = { title: d.title, dark: d.body.classList.contains('dark'), y: 0, fresh: true };
      p.scripts = [].slice.call(d.querySelectorAll('script[src]')).map(function (s) { return { src: s.getAttribute('src'), module: s.type === 'module' }; });
      var about = d.querySelector('meta[name="description"]'); p.about = about && about.content;
      // Parsed this way, what is inside <noscript> would count.
      [].forEach.call(main.querySelectorAll('noscript'), function (n) { n.remove(); });
      p.main = document.importNode(main, true);
      // Every picture on it is fetched now, the top ones first, so nothing is
      // still loading by the time the page is opened or scrolled.
      var pics = [].slice.call(p.main.querySelectorAll('img'));
      pics.forEach(function (i, n) { if (saving && n > 1) return; if (n > 1) i.fetchPriority = 'low'; if (!thin || n < 2) i.loading = 'eager'; });
      p.ready = Promise.all(pics.slice(0, 2).map(function (i) { return i.decode().catch(function () {}); }));
      return (kept[f] = p);
    }).catch(function (e) { delete coming[f]; throw e; }));
  }
  function grab(l) { get(file(l)).catch(function () {}); }
  links.forEach(function (l) { l.addEventListener('pointerenter', function () { grab(l); }); });
  /* ------------------------------------------------- what loads, in order */
  // This page first and all of it, animations too. Then Home, then the other
  // pages one at a time, then the full-size photos. sw.js keeps each lot.
  var store = !saving && navigator.serviceWorker && /(^|\.)github\.io$|^localhost$/.test(location.hostname) && version;
  if (store) navigator.serviceWorker.register('sw.js?v=' + version).catch(function () { store = false; });
  if (performance.setResourceTimingBufferSize) performance.setResourceTimingBufferSize(600);
  function keep(more, done) {
    if (!store) return;
    var all = [location.origin + location.pathname].concat(performance.getEntriesByType('resource').map(function (e) { return e.name; }), more || []);
    all = all.filter(function (u, i) { return u.indexOf(location.origin + '/') === 0 && all.indexOf(u) === i; });
    navigator.serviceWorker.ready.then(function (r) { if (r.active) r.active.postMessage({ files: all, done: done }); });
  }
  function pictures(root) {
    return Promise.all([].map.call(root.querySelectorAll('img'), function (i) {
      if (i.loading === 'lazy') { i.fetchPriority = 'low'; i.loading = 'eager'; }
      return i.complete ? 0 : new Promise(function (ok) { i.addEventListener('load', ok, { once: true }); i.addEventListener('error', ok, { once: true }); setTimeout(ok, 20000); });
    }));
  }
  function moving() {
    if (reduced.matches || !document.querySelector('main [data-toy], main .turntable, main .toys')) return 0;
    return Promise.all(['hero', 'tiles', 'homelab', 'brackets'].map(function (f) { return import('./3d/' + f + '.js').catch(function () {}); }));
  }
  // Nothing extra is fetched or read while the opening is playing or the page is
  // being scrolled: that is when it would be felt.
  var scrolled = 0, opened = performance.now(), thin = navigator.connection && navigator.connection.effectiveType && navigator.connection.effectiveType !== '4g';
  addEventListener('scroll', function () { scrolled = performance.now(); }, { passive: true });
  function calm() {
    return new Promise(function (ok) {
      (function ask() {
        var now = performance.now();
        if (now - opened > 4000 && now - scrolled > 700) { if (window.requestIdleCallback) requestIdleCallback(ok, { timeout: 1500 }); else ok(); } else setTimeout(ask, 250);
      })();
    });
  }
  if (!saving) {
    var start = function () {
      var order = ['index.html'].concat(links.map(file)).filter(function (f, i, l) { return f !== here && l.indexOf(f) === i; });
      Promise.all([pictures(document.querySelector('main')), moving()]).then(function () {
        keep();
        return order.reduce(function (before, f) {
          return before.then(calm).then(function () { return get(f); }).then(function (p) { return (thin ? Promise.resolve() : pictures(p.main)).then(function () { keep(p.scripts.map(function (x) { return new URL(x.src, location).href; })); }); }).catch(function () {});
        }, Promise.resolve());
      }).then(function () {
        var p = kept['photography.html'], big = p ? [].map.call(p.main.querySelectorAll('a.photo'), function (a) { return a.href; }) : [];
        if (store) keep(big, true); else if (here === 'photography.html') big.forEach(function (u) { var i = new Image(); i.fetchPriority = 'low'; i.src = u; });
      });
    };
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
  }

  function run(list) {
    return list.reduce(function (before, s) {
      return before.then(function () {
        if (loaded[s.src]) return;
        loaded[s.src] = true;
        return new Promise(function (done) {
          var e = document.createElement('script');
          e.src = s.src; e.async = false; if (s.module) e.type = 'module';
          e.onload = e.onerror = done; document.body.append(e);
        });
      });
    }, Promise.resolve());
  }

  // The page being left goes into a frame of its own at the same scroll, over
  // the new one, and fades. Nothing is ever blank in between.
  function lay(old) {
    if (cover) cover.remove();
    var y = window.scrollY, c = getComputedStyle(document.body), box = document.createElement('div');
    box.className = 'leaving'; box.setAttribute('aria-hidden', 'true'); box.inert = true;
    box.style.setProperty('--bg', c.getPropertyValue('--bg')); box.style.setProperty('--fg', c.getPropertyValue('--fg'));
    box.style.backgroundColor = getComputedStyle(old).backgroundColor; box.style.color = c.color;
    document.body.append(box); box.append(old); box.scrollTop = y;
    box.getAnimations({ subtree: true }).forEach(function (a) { if (a.timeline === document.timeline) try { a.finish(); } catch (e) { a.cancel(); } });
    cover = box;
    return box;
  }

  // Every step back or forward goes to where that step was left: its scroll,
  // and the job it had picked. The place is written into the step itself.
  var still = 0;
  function note() { clearTimeout(still); try { history.replaceState(Object.assign({}, history.state, { y: Math.round(window.scrollY) }), ''); } catch (e) { /* framed */ } }
  window.addEventListener('scroll', function () { clearTimeout(still); still = setTimeout(note, 180); }, { passive: true });
  try { history.scrollRestoration = 'manual'; } catch (e) { /* framed */ }
  function away(url) { note(); try { history.pushState(null, '', url); } catch (e) { /* framed */ } }

  function open(url, back, y) {
    var f = file(url), mine = ++turn;
    if (f === here) {
      mark(f);
      if (!back && url.href !== location.href) away(url);
      show(url, false);
      if (back && y != null) { window.scrollTo({ top: y, behavior: 'instant' }); return; }
      var t = url.hash && document.getElementById(url.hash.slice(1));
      if (t) t.scrollIntoView(); else window.scrollTo(0, 0);
      return;
    }
    mark(f);
    get(f).then(function (p) {
      return Promise.race([p.ready, new Promise(function (r) { setTimeout(r, 350); })]).then(function () {
        if (mine !== turn) return;
        var was = kept[here], shut = document.querySelector('.lightbox:not([hidden]) .lightbox-close'), inside = was.main.contains(document.activeElement);
        if (shut) shut.click();
        was.y = window.scrollY;
        if (!back) away(url);
        var spot = was.main.nextSibling, box = lay(was.main);
        document.body.insertBefore(p.main, spot);
        document.body.classList.toggle('dark', p.dark); document.body.toggleAttribute('data-dark', p.dark);
        document.title = p.title;
        var meta = document.querySelector('meta[name="description"]'); if (meta && p.about) meta.content = p.about;
        here = f;
        var t = url.hash && document.getElementById(url.hash.slice(1));
        window.scrollTo({ top: back ? (y == null ? p.y : y) : 0, behavior: 'instant' });
        if (t && !back) t.scrollIntoView({ behavior: 'instant' });
        if (inside) { p.main.tabIndex = -1; p.main.focus({ preventScroll: true }); }
        said.textContent = p.title;
        var end = function () { box.remove(); if (cover === box) cover = null; if (!was.main.isConnected) was.main.remove(); };
        if (reduced.matches) end();
        else box.animate({ opacity: [1, 0] }, { duration: 320, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' }).onfinish = end;
        var fresh = p.fresh; p.fresh = false;
        show(url, fresh);
        run(p.scripts).then(function () { if (fresh) document.dispatchEvent(new CustomEvent('page:ready', { detail: { url: url } })); });
      });
    }).catch(function () { location.href = url.href; });
  }
  function show(url, fresh) { document.dispatchEvent(new CustomEvent('page:show', { detail: { url: url, page: file(url), fresh: fresh } })); }

  var said = document.createElement('p');
  said.className = 'sr-only'; said.setAttribute('role', 'status'); document.body.append(said);

  document.addEventListener('click', function (e) {
    var l = e.target.closest && e.target.closest('a[href]');
    if (!l || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || l.target || l.hasAttribute('download')) return;
    if (slid && dock.contains(l)) { slid = false; e.preventDefault(); return; }
    var u = new URL(l.href), base = location.pathname.replace(/[^/]*$/, '');
    if (u.origin !== location.origin || u.pathname.replace(/[^/]*$/, '') !== base || !/^(\w+\.html)?$/.test(u.pathname.slice(base.length))) return;
    if (file(u) === here && u.hash && !u.search) { note(); return; }
    e.preventDefault();
    open(u);
  });
  window.addEventListener('popstate', function (e) {
    clearTimeout(still);
    var s = e.state || {};
    if (e.defaultPrevented || s.photo) return;
    open(new URL(location.href), true, s.y);
  });
  // A reload comes back to the same place too.
  if (history.state && history.state.y && !location.hash) window.scrollTo({ top: history.state.y, behavior: 'instant' });
})();
