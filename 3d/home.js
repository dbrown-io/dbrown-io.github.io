// Loads only the 3D that is needed: the hero straight away, the homelab when it is nearly on screen. If anything is missing
// (no WebGL, reduced motion, data saver) the page stays as plain words,
// pictures and links.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };
const still = () => { const t = document.querySelector('.toys'); if (t) t.classList.add('is-still'); };
if (calm || !webgl()) still();
else {
  // Each piece is set up once, also on pages that pages.js swaps in later.
  const done = new WeakSet(), one = (q) => { const e = document.querySelector('main ' + q); if (!e || done.has(e)) return null; done.add(e); return e; };
  const go = () => {
    const h = one('.toys'), lab = one('.lab');
    if (h) import('./hero.js').then((m) => m.hero(h)).catch(still);
    // Services and Experience: the pictures come alive as they near the screen.
    const soon = (els, f) => { if (!els.length) return; const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); f(); } }, { rootMargin: '60% 0px' }); els.forEach((e) => io.observe(e)); };
    const pics = [...document.querySelectorAll('main img[data-toy]')].filter((i) => !done.has(i) && done.add(i)), turn = one('.turntable');
    soon(pics, () => import('./tiles.js').then((m) => m.tiles(pics)).catch(() => {}));
    soon(turn ? [turn] : [], () => import('./homelab.js').then((m) => m.homelab(turn, true)).catch(() => {}));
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
