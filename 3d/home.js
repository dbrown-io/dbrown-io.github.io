// Loads only the 3D that is needed: the hero straight away, the homelab when it is nearly on screen. If anything is missing
// (no WebGL, reduced motion, data saver) the page stays as plain words,
// pictures and links.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };
const still = () => { const t = document.querySelector('.toys'); if (t) t.classList.add('is-still'); };
if (calm || !webgl()) still();
else {
  // Resolves once the page has been still for a moment and has time to spare.
  let moved = 0;
  addEventListener('scroll', () => { moved = performance.now(); }, { passive: true });
  const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 60);
  const rest = () => new Promise((ok) => { const ask = () => idle(() => (performance.now() - moved > 350 ? ok() : setTimeout(ask, 200))); ask(); });
  // Each piece is set up once, also on pages that pages.js swaps in later.
  const done = new WeakSet(), one = (q) => { const e = document.querySelector('main ' + q); if (!e || done.has(e)) return null; done.add(e); return e; };
  const go = () => {
    const h = one('.toys'), lab = one('.lab');
    if (h) { const f = h.parentElement; f.classList.add('fly'); import('./hero.js').then((m) => m.hero(h, rest)).catch(() => { f.classList.remove('fly'); document.querySelector('.jobs-list .six')?.classList.remove('awaiting'); still(); }); }
    // Services and Experience: the pictures come alive as they near the screen.
    const soon = (els, f) => { if (!els.length) return; const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); f(); } }, { rootMargin: '60% 0px' }); els.forEach((e) => io.observe(e)); };
    const pics = [...document.querySelectorAll('main img[data-toy]')].filter((i) => !done.has(i) && done.add(i)), turn = one('.turntable');
    // On Home they are made ready while nothing is moving, once the headline has
    // settled, and not when they come near: that is in the middle of the show.
    if (h) setTimeout(() => { pics.forEach((i) => { i.loading = 'eager'; }); rest().then(() => import('./tiles.js')).then((m) => m.tiles(pics, rest)).catch(() => {}).then(() => { if (turn) return rest().then(() => import('./homelab.js')).then((m) => m.homelab(turn, true)); }).catch(() => {}); }, 1800);
    else soon(pics, () => import('./tiles.js').then((m) => m.tiles(pics, rest)).catch(() => {}));
    soon(turn && !h ? [turn] : [], () => rest().then(() => import('./homelab.js')).then((m) => m.homelab(turn, true)).catch(() => {}));
    if (lab) {
      lab.classList.add('is-tall');
      const io = new IntersectionObserver((es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        import('./homelab.js').then((m) => m.homelab(lab)).catch(() => lab.classList.remove('is-tall'));
      }, { rootMargin: '120% 0px' });
      io.observe(lab);
    }
  };
  if (document.prerendering) document.addEventListener('prerenderingchange', go, { once: true }); else go();
  document.addEventListener('page:show', (e) => { if (e.detail.fresh) go(); });
}
