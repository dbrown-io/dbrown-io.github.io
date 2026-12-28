// The seven jobs, floating round the headline. They drift, get out of the
// pointer's way, bump into each other, and can be picked up and thrown. A tap
// opens the booking form with that job chosen.
import { T, studio, mats, damp } from './studio.js';
import { jobs, bloom } from './jobs.js';

export function hero(box) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  box.prepend(canvas);
  const { r, scene, camera, fit, pace } = studio(canvas, { fov: 26, fill: 0.05, exposure: 1.05 });
  camera.position.z = 16;
  const label = box.querySelector('.job-label');
  const links = {};
  document.querySelectorAll('.job-links a').forEach((a) => { links[a.dataset.job] = a; });

  // Where each one lives, as fractions of the screen from its middle, and its
  // size. Wide screens put them round the words; tall ones use zones() below.
  const wide = { dog: [-0.75, 0.42, 1.12], photography: [0.72, 0.42, 1.2], wash: [0.78, -0.46, 1.2], printing: [-0.8, -0.42, 1.12], pc: [0.3, 0.64, 0.74], garden: [-0.3, 0.62, 0.7], tutoring: [0.02, -0.68, 0.76] };
  const tilt = { dog: [0.4, 0.3, 0], photography: [0.12, -0.5, 0.1], wash: [0.3, -0.75, 0.08], printing: [0.24, 0.5, 0.06], pc: [0.35, 0.55, 0.3], garden: [0.35, 0.4, -0.14], tutoring: [0.5, 0.6, 0.12] };
  const things = Object.keys(wide).map((k, i) => {
    const m = mats(), o = jobs[k](m), hold = new T.Group();
    hold.add(o); scene.add(hold);
    hold.traverse((n) => { n.userData.k = i; });
    return { k, o: hold, i, p: new T.Vector3(0, 0, -6), v: new T.Vector3(), home: new T.Vector3(), rot: new T.Vector3(...tilt[k]), spin: new T.Vector3(), size: 0, want: 1, warm: 0, tint: bloom(k, m) };
  });

  let W = 1, H = 1;
  /* ------------------------------------------ phones and tablets */
  // Everything here works in screen pixels; put() and size() turn them into
  // the scene's units. None of it runs on a wide screen.
  const tall = () => camera.aspect <= 1.05;
  const view = { w: 1, h: 1, top: 0, end: 0 };
  // How big each model is as built: the mean of its two longest sides. This
  // three.js has no Box3, so the corners are read off the geometry.
  things.forEach((t) => {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], v = new T.Vector3();
    t.o.updateMatrixWorld(true);
    t.o.traverse((n) => {
      const a = n.geometry && n.geometry.attributes.position;
      for (let i = 0; a && i < a.count; i++) v.fromBufferAttribute(a, i).applyMatrix4(n.matrixWorld).toArray().forEach((c, j) => { lo[j] = Math.min(lo[j], c); hi[j] = Math.max(hi[j], c); });
    });
    const [a, b] = hi.map((c, j) => c - lo[j]).sort((p, q) => q - p);
    t.ext = Math.max((a + b) / 2, a * 0.86);
  });
  const by = (k) => things.find((t) => t.k === k);
  const put = (v, x, y) => v.set((x / view.w * 2 - 1) * W, (1 - y / view.h * 2) * H, 0);
  const size = (t, d) => d / t.ext * 2 * H / view.h;
  // The free room over and under the words, clear of the two bars.
  function measure() {
    const b = canvas.getBoundingClientRect(), kids = [...box.querySelector('.toys-text').children];
    view.w = b.width; view.h = b.height;
    view.top = kids[0].getBoundingClientRect().top - b.top;
    view.end = kids[kids.length - 1].getBoundingClientRect().bottom - b.top;
    const zone = (a, z) => ({ a, h: Math.max(60, z - a), y(f) { return this.a + this.h * f; } });
    return [zone(66, view.top - 8), zone(view.end + 12, b.height - 86)];
  }
  // Four have a place; three wait off the side and take turns.
  const cast = ['dog', 'photography', 'printing', 'wash'].map(by), queue = ['garden', 'tutoring', 'pc'].map(by);
  let places = [], wait = null;
  const seat = (t, i) => { const p = places[i]; t.off = false; t.want = size(t, p.d); t.drift = 0.7; put(t.home, p.x, p.y); };
  const bench = (t, i) => { const p = places[i]; t.off = true; t.want = size(t, p.d); put(t.home, p.x < view.w / 2 ? -p.d : view.w + p.d, p.y); };
  function arrange() {
    const [up, down] = measure(), d = Math.min(view.w * 0.36, up.h * 0.72, down.h * 0.66);
    places = [[up, 0.26, 0.56], [up, 0.74, 0.46], [down, 0.26, 0.42], [down, 0.74, 0.6]].map(([z, x, y]) => ({ d, x: view.w * x, y: z.y(y) }));
    cast.forEach(seat);
    queue.forEach((t) => { bench(t, 1); t.p.copy(t.home); t.v.set(0, 0, 0); });
  }
  function run(dt) {
    if (!wait) return;
    wait.t -= dt;
    if (wait.t > 0) return;
    const t = queue.shift(), i = wait.i; wait = null;
    bench(t, i); t.p.copy(t.home); t.v.set(0, 0, 0);
    cast[i] = t; seat(t, i);
  }
  const turns = [0, 3, 1, 2];
  const pick = (n) => cast[turns[n % 4]] || cast[turns[(n + 1) % 4]];
  // After each press, the one pressed two turns ago makes way for the next.
  function done(n) {
    const i = turns[(n + 2) % 4], old = cast[i];
    if (wait || !old) return;
    bench(old, i); queue.push(old); cast[i] = null; wait = { i, t: 0.6 };
  }
  function layout() {
    fit();
    H = Math.tan(camera.fov * Math.PI / 360) * 16; W = H * camera.aspect;
    if (tall()) { arrange(); return; }
    things.forEach((t) => { t.off = false; t.drift = 1; });
    const set = wide, k = Math.min(1, W / 5.6);
    things.forEach((t) => { const [x, y, s] = set[t.k]; t.want = s * k * 0.98; const room = Math.max(0, W - t.want * 1.62); t.home.set(Math.min(room, Math.max(-room, x * W)), y * H, 0); });
  }
  layout();
  // They burst out from behind the headline, already moving.
  things.forEach((t) => { if (t.off) return; t.p.copy(t.home).multiplyScalar(0.3).setZ(-2.5); t.v.copy(t.home).multiplyScalar(3); t.v.z = 8; t.spin.set(-t.home.y, t.home.x, 0).multiplyScalar(0.5); });

  const ray = new T.Raycaster(), at = new T.Vector2(), to3 = (e) => { const b = canvas.getBoundingClientRect(); at.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); return new T.Vector3(at.x * W, at.y * H, 0); };
  const hit = () => { ray.setFromCamera(at, camera); const h = ray.intersectObjects(scene.children.filter((c) => c.visible), true)[0]; return h ? things[h.object.userData.k] : null; };
  let near = null, over = null, held = null, moved = 0, last3 = null, lastT = 0;
  function hover(t) {
    if (t === over) return;
    over = t;
    box.style.cursor = t ? 'grab' : '';
    label.classList.toggle('on', !!t);
    if (t) label.textContent = links[t.k].textContent;
  }
  box.addEventListener('pointermove', (e) => {
    const q = to3(e); near = e.pointerType === 'mouse' ? q : null;
    if (held) {
      const dt = Math.max(8, e.timeStamp - lastT) / 1000;
      moved += q.distanceTo(last3) * 100;
      if (moved > 14) label.classList.remove('on');
      held.v.lerp(q.clone().sub(last3).divideScalar(dt), 0.5);
      held.grab.copy(q); last3 = q; lastT = e.timeStamp;
    } else if (e.pointerType === 'mouse') {
      const t = e.target.closest('a') ? null : hit();
      if (t) { real = true; hover(t); } else if (real) { real = false; hover(null); }
    }
    wake();
  });
  box.addEventListener('pointerleave', () => { near = null; if (!held) { real = false; hover(null); } });
  box.addEventListener('pointerdown', (e) => {
    if (e.button || e.target.closest('a')) return;
    const q = to3(e), t = hit();
    if (!t) return;
    held = t; t.grab = q.clone(); t.off = t.p.clone().sub(q); moved = 0; last3 = q; lastT = e.timeStamp;
    hover(t); box.style.cursor = 'grabbing';
    try { box.setPointerCapture(e.pointerId); } catch (x) { /* gone already */ }
  });
  const drop = (e) => {
    if (!held) return;
    const t = held; held = null; box.style.cursor = '';
    if (e.type === 'pointerup' && moved < 14) { links[t.k].click(); return; }
    if (e.timeStamp - lastT > 90) t.v.set(0, 0, 0);
    real = false; hover(null);
    t.v.clampLength(0, 26);
    t.spin.set(-t.v.y, t.v.x, 0).multiplyScalar(0.35);
  };
  box.addEventListener('pointerup', drop);
  box.addEventListener('pointercancel', drop);

  /* ------------------------------------------ the cursor that shows how */
  // A second pointer that never stops drifting over and pressing things, so it
  // is plain the objects can be pressed, on a phone as much as on a computer.
  // It leaves whatever a real pointer is on alone, and steps aside for a drag.
  const ghost = document.createElement('span');
  ghost.className = 'ghost'; ghost.setAttribute('aria-hidden', 'true');
  ghost.innerHTML = '<i></i><svg viewBox="0 0 24 24"><path d="M5 2.5v17.2l4.6-4.3 2.9 6.6 3.1-1.4-2.9-6.4h6.3z"/></svg>';
  box.append(ghost);
  const tour = ['dog', 'wash', 'printing', 'photography', 'garden'].map((k) => things.find((t) => t.k === k));
  const demo = { on: false, n: 0, t: 0, x: 0, y: 0, vx: 0, vy: 0, pressed: false };
  let real = false;   // a real pointer is on an object
  function show(dt) {
    if (clock < 1.5) return;
    if (!demo.on) { const b = canvas.getBoundingClientRect(); demo.on = true; demo.x = b.width * 0.5; demo.y = b.height * 0.84; }
    ghost.classList.toggle('on', !held);
    if (held) { demo.t = 0; demo.pressed = false; return; }
    const t = tall() ? pick(demo.n) : tour[demo.n % tour.length], b = canvas.getBoundingClientRect(), s = tmp.copy(t.p).project(camera);
    const gx = Math.min(b.width - 40, Math.max(20, (s.x + 1) / 2 * b.width)), gy = (1 - s.y) / 2 * b.height;
    // A light spring, so it sweeps over and settles like a hand would.
    demo.vx += ((gx - demo.x) * 15 - demo.vx * 7.4) * dt; demo.vy += ((gy - demo.y) * 20 - demo.vy * 8.2) * dt;
    demo.x += demo.vx * dt; demo.y += demo.vy * dt;
    ghost.style.transform = `translate(${demo.x}px, ${demo.y}px)`;
    const there = Math.hypot(gx - demo.x, gy - demo.y) < 34;
    if (there || demo.t) demo.t += dt;
    if (there && !real) hover(t);
    if (demo.t > 0.65 && !demo.pressed) { demo.pressed = true; ghost.classList.add('press'); t.size *= 0.84; t.spin.set(0.6, 5.2, 0); }
    if (demo.t > 0.95) ghost.classList.remove('press');
    if (demo.t > 2.1) { if (!real) hover(null); if (tall()) done(demo.n); demo.n++; demo.t = 0; demo.pressed = false; }
  }

  const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  let raf = 0, last = 0, clock = 0, seen = true;
  const tmp = new T.Vector3();
  const printer = things.find((t) => t.k === 'printing').o.children[0].userData;
  function step(dt) {
    clock += dt;
    // The printer keeps printing: down to the bed, up the vase, out of the way,
    // a moment to look at it, then it is taken off and the next one starts.
    const c = (clock + 12) % 34;
    printer.run(Math.min(1, Math.max(0, (c - 1.2) / 24)), 1 - ease(c / 1.2) + ease((c - 25.2) / 1.4), ease((c - 32.6) / 1.2));
    if (tall()) run(dt);
    things.forEach((t) => {
      // Whatever is pointed at blooms into its real colour, and lets it go slowly.
      const on = t === over || t === held; t.warm = damp(t.warm, on ? 1 : 0, on ? 5 : 0.9, dt); t.tint(t.warm);
      const born = clock - t.i * 0.025;
      if (born < 0) return;
      t.size = damp(t.size, t.want * (t === over ? 1.1 : 1), clock < 1.2 ? 11 : 6, dt);
      if (t === held) { tmp.copy(t.grab).add(t.off); t.p.lerp(tmp, 1 - Math.exp(-24 * dt)); t.p.z = damp(t.p.z, 1.2, 8, dt); return; }
      const fx = Math.sin(clock * 0.5 + t.i * 1.7) * 0.12 * (t.drift ?? 1), fy = Math.cos(clock * 0.62 + t.i * 2.3) * 0.16 * (t.drift ?? 1);
      tmp.copy(t.home); tmp.x += fx; tmp.y += fy; tmp.sub(t.p);
      // A tight spring for the launch, a loose one for drifting about after.
      const fast = clock < 1.1;
      t.v.addScaledVector(tmp, (fast ? 62 : 9) * dt);
      if (near && !held && t !== over) { tmp.copy(t.p).sub(near); tmp.z = 0; const d = tmp.length(); if (d < 2.2 && d > 0.01) t.v.addScaledVector(tmp, (2.2 - d) / d * 3.2 * dt); }
      t.v.multiplyScalar(Math.exp((fast ? -12.5 : -2.7) * dt));
    });
    // Two that overlap push each other apart.
    for (let a = 0; a < things.length; a++) for (let b = a + 1; b < things.length; b++) {
      const A = things[a], B = things[b]; if (!A.size || !B.size || A.off || B.off) continue;
      tmp.copy(A.p).sub(B.p); const d = tmp.length(), need = (A.size + B.size) * 0.98;
      if (d < need && d > 0.001 && Math.abs(A.p.z) < 2) {
        tmp.divideScalar(d); const push = (need - d) * 14 * dt;
        if (A !== held) A.v.addScaledVector(tmp, push * 4); if (B !== held) B.v.addScaledVector(tmp, -push * 4);
        if (held === A) B.spin.addScaledVector(tmp, push * 5); if (held === B) A.spin.addScaledVector(tmp, push * 5);
      }
    }
    things.forEach((t) => {
      t.o.visible = !t.off || Math.abs(t.p.x) < W + t.size;
      if (t !== held) t.p.addScaledVector(t.v, dt);
      t.spin.multiplyScalar(Math.exp(-0.9 * dt));
      t.rot.addScaledVector(t.spin, dt);
      const [x, y, z] = tilt[t.k], calm = Math.max(0, 1 - t.spin.length());
      // Back to its best side, by the short way round.
      ['x', 'y', 'z'].forEach((c, i) => { const want = [x, y, z][i], off = Math.atan2(Math.sin(t.rot[c] - want), Math.cos(t.rot[c] - want)); t.rot[c] -= off * (1 - Math.exp(-1.6 * calm * dt)); });
      t.o.position.copy(t.p);
      t.o.scale.setScalar(Math.max(0.0001, t.size));
      const lean = near ? near.x / W * 0.16 : 0;
      t.o.rotation.set(t.rot.x + Math.sin(clock * 0.45 + t.i) * 0.09 - (near ? near.y / H * 0.1 : 0), t.rot.y + Math.sin(clock * 0.35 + t.i * 2) * 0.16 + lean, t.rot.z);
    });
    const named = over;
    if (named) {
      const s = named.p.clone().add(new T.Vector3(0, -named.size * 1.12, 0)).project(camera), b = canvas.getBoundingClientRect(), half = label.offsetWidth / 2 + 12;
      const x = Math.min(b.width - half, Math.max(half, (s.x + 1) / 2 * b.width));
      let y = Math.min(b.height - (tall() ? 130 : 56), (1 - s.y) / 2 * b.height);
      // On a phone it stays on its own side of the words.
      if (tall()) y = named.p.y > (1 - (view.top + view.end) / view.h) * H ? Math.min(y, view.top - label.offsetHeight - 8) : Math.max(y, view.end + 8);
      label.style.transform = `translate(${x}px, ${y}px) translate(-50%, 0)`;
    }
  }
  function frame(now) {
    raf = 0;
    if (!seen || document.hidden) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(Math.max(0, now - last) / 1000, 0.05); last = now;
    pace(dt); step(dt); show(dt); r.render(scene, camera);
  }
  function wake() { if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; wake(); }).observe(box);
  document.addEventListener('visibilitychange', wake);
  new ResizeObserver(() => { if (canvas.clientWidth) { layout(); wake(); } }).observe(box);
  wake();
  canvas.classList.add('on');
}
