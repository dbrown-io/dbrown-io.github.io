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
  const wide = { dog: [-0.76, 0.42, 1.26], photography: [0.72, 0.42, 1.2], wash: [0.78, -0.46, 1.2], printing: [-0.8, -0.42, 1.12], pc: [0.3, 0.64, 0.74], garden: [-0.3, 0.62, 0.7], tutoring: [0.02, -0.8, 0.6] };
  const tilt = { dog: [0.62, 0.3, 0], photography: [0.12, -0.5, 0.1], wash: [0.3, -0.75, 0.08], printing: [0.24, 0.5, 0.06], pc: [0.35, 0.55, 0.3], garden: [0.35, 0.4, -0.14], tutoring: [0.5, 0.6, 0.12] };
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
    t.ext = Math.max((a + b) / 2, a * 0.86) * (t.k === 'dog' ? 0.84 : 1);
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
    // Clear of the lower bar too, if there is room for that above the fold.
    const low = Math.min(b.height, innerHeight) - 86;
    view.low = low > view.end + 70 ? low : b.height - 86;
    return [zone(66, view.top - 8), zone(view.end + 12, view.low)];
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
  // After each press, whichever has gone longest without one makes way.
  const stale = [0, 1, 2, 3];
  function done(t) {
    const j = cast.indexOf(t);
    if (j >= 0) stale.push(stale.splice(stale.indexOf(j), 1)[0]);
    const i = stale[0], old = cast[i];
    if (wait || !old || old === t) return;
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
    held = t; t.grab = q.clone(); t.grip = t.p.clone().sub(q); moved = 0; last3 = q; lastT = e.timeStamp;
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
  const rnd = (a, b) => a + Math.random() * (b - a), any = (l) => l[Math.floor(Math.random() * l.length)];
  // Shapes a move can take, as [along, across] at s from 0 to 1. All of them
  // start and end at nothing, so they only ever bend the way there.
  const bends = {
    arc: (s) => [0, Math.sin(Math.PI * s)],
    late: (s) => [0, Math.sin(Math.PI * s * s)],
    wave: (s) => [0, Math.sin(2 * Math.PI * s) * 0.6],
    loop: (s) => { const q = Math.min(1, Math.max(0, (s - 0.25) / 0.5)), w = 2 * Math.PI * q * q * (3 - 2 * q); return [Math.sin(w) * 0.5, (1 - Math.cos(w)) * 0.5]; },
  };
  const demo = { on: false, x: 0, y: 0, go: null, seen: [] };
  let real = false;   // a real pointer is on an object
  // Somewhere to go next: an object it has not just been to, or now and then
  // an empty spot. How it gets there and what it does there are picked too.
  function plan(b) {
    const on = (tall() ? cast : tour).filter((t) => t && !t.off), fresh = on.filter((t) => !demo.seen.includes(t));
    const t = Math.random() < 0.16 ? null : any(fresh.length ? fresh : on) || null;
    if (t) demo.seen = [t, ...demo.seen].slice(0, 2);
    const g = { t, s: 0, wait: 0, x0: demo.x, y0: demo.y, x: rnd(0.12, 0.88) * b.width, y: rnd(0.12, 0.8) * b.height, ax: rnd(-0.25, 0.25), ay: rnd(-0.25, 0.25), w: rnd(1.1, 2.3), clicks: 0 };
    const [x, y] = spot(g, b), far = Math.hypot(x - g.x0, y - g.y0), dice = Math.random();
    g.bend = bends[dice < 0.5 ? 'arc' : dice < 0.7 ? 'late' : dice < 0.88 ? 'wave' : 'loop'];
    g.size = Math.min(far * rnd(0.12, 0.42), b.height * 0.3) * (Math.random() < 0.5 ? -1 : 1);
    // The whole way there has to stay in the picture: bend the other way if
    // that fits better, then flatten the curve until it does.
    const strays = (size) => { let most = 0; for (let i = 1; i < 16; i++) { const [px, py] = along(g, i / 16, x, y, size); most = Math.max(most, 14 - px, px - b.width + 44, 14 - py, py - b.height + 48); } return most; };
    if (strays(g.size) > strays(-g.size)) g.size *= -1;
    for (let i = 0; i < 8 && strays(g.size) > 0; i++) g.size *= 0.66;
    // Fitts's law: a hand takes longer the further it has to go.
    g.time = (0.3 + 0.27 * Math.log2(far / 40 + 1)) * rnd(0.8, 1.35);
    g.press = t ? any([0, 1, 1, 1, 1, 2]) : 0;
    g.first = rnd(0.25, 0.8); g.stay = t ? g.first + g.press * 0.34 + rnd(0.7, 1.7) : rnd(0.1, 0.5);
    return g;
  }
  // A point on the way to x, y: straight there, plus the bend, turned to match.
  function along(g, e, x, y, size) {
    const dx = x - g.x0, dy = y - g.y0, far = Math.hypot(dx, dy) || 1, [u, v] = g.bend(e);
    return [g.x0 + dx * e + (dx * u - dy * v) / far * size, g.y0 + dy * e + (dy * u + dx * v) / far * size];
  }
  // Where the target is now. An object keeps drifting, so this is asked every
  // frame, and the pointer strays over it in a slow figure of eight.
  function spot(g, b) {
    if (!g.t) return [g.x, g.y];
    const s = tmp.copy(g.t.p).project(camera), k = g.t.size / H * b.height / 2;
    const x = (s.x + 1) / 2 * b.width + k * (g.ax + 0.16 * Math.sin(g.wait * g.w)), y = (1 - s.y) / 2 * b.height + k * (g.ay + 0.12 * Math.sin(g.wait * g.w * 2));
    return [Math.min(b.width - 40, Math.max(20, x)), Math.min(b.height - 40, Math.max(10, y))];
  }
  function show(dt) {
    if (clock < 1.5) return;
    const b = canvas.getBoundingClientRect();
    if (!demo.on) { demo.on = true; demo.x = b.width * rnd(0.3, 0.7); demo.y = b.height * 0.84; }
    // On a phone it goes behind the words and out the other side, never over a button.
    ghost.classList.toggle('on', !held && !(tall() && demo.y > view.top - 30 && demo.y < view.end + 4));
    if (held) { demo.go = null; ghost.classList.remove('press'); return; }
    if (!demo.go || (demo.go.t && demo.go.t.off)) { ghost.classList.remove('press'); demo.go = plan(b); }
    const g = demo.go, [x, y] = spot(g, b);
    g.s = Math.min(1, g.s + dt / g.time);
    // Minimum jerk: the speed curve of a real arm, slow, quick, slow.
    const e = g.s ** 3 * (10 - 15 * g.s + 6 * g.s * g.s), [px, py] = along(g, e, x, y, g.size);
    demo.x = damp(demo.x, Math.min(b.width - 24, Math.max(8, px)), 18, dt); demo.y = damp(demo.y, Math.min(b.height - 30, Math.max(8, py)), 18, dt);
    ghost.style.transform = `translate(${demo.x}px, ${demo.y}px)`;
    if (g.s < 1) { if (g.s > 0.92 && g.t && !real) hover(g.t); return; }
    g.wait += dt;
    if (g.t && !real) hover(g.t);
    if (g.clicks < g.press && g.wait > g.first + g.clicks * 0.34) { g.clicks++; g.up = g.wait + 0.2; ghost.classList.add('press'); g.t.size *= 0.84; g.t.spin.set(rnd(-0.9, 0.9), any([-1, 1]) * rnd(3.6, 5.6), 0); }
    if (g.up && g.wait > g.up) { g.up = 0; ghost.classList.remove('press'); }
    if (g.wait > g.stay) { if (!real) hover(null); if (g.t && tall()) done(g.t); demo.go = null; }
  }

  const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  let raf = 0, last = 0, clock = 0, seen = true;
  const tmp = new T.Vector3();
  const line = box.querySelector('.vouch'), field = { x: 0, y: 0, w: 0, h: 0, at: 0 };
  function guard() {
    field.at = clock + 0.5;
    if (!line) return;
    const b = canvas.getBoundingClientRect(), r = line.getBoundingClientRect(), wide = Math.max(...[...line.children].map((a) => a.offsetWidth));
    field.x = ((r.left + r.right) / 2 - b.left) / b.width * 2 * W - W; field.y = H - ((r.top + r.bottom) / 2 - b.top) / b.height * 2 * H;
    field.w = wide / b.width * W; field.h = r.height / b.height * H;
  }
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
      if (t === held) { tmp.copy(t.grab).add(t.grip); t.p.lerp(tmp, 1 - Math.exp(-24 * dt)); t.p.z = damp(t.p.z, 1.2, 8, dt); return; }
      const fx = Math.sin(clock * 0.5 + t.i * 1.7) * 0.12 * (t.drift ?? 1), fy = Math.cos(clock * 0.62 + t.i * 2.3) * 0.16 * (t.drift ?? 1);
      tmp.copy(t.home); tmp.x += fx; tmp.y += fy; tmp.sub(t.p);
      // A tight spring for the launch, a loose one for drifting about after.
      const fast = clock < 1.1;
      t.v.addScaledVector(tmp, (fast ? 62 : 9) * dt);
      if (near && !held && t !== over) { tmp.copy(t.p).sub(near); tmp.z = 0; const d = tmp.length(); if (d < 2.2 && d > 0.01) t.v.addScaledVector(tmp, (2.2 - d) / d * 3.2 * dt); }
      t.v.multiplyScalar(Math.exp((fast ? -12.5 : -2.7) * dt));
    });
    // A field round the line about the dogs: whatever drifts or is thrown at it
    // slides off, so the words can always be read. A held one may cross it.
    if (clock > field.at) guard();
    if (field.w) things.forEach((t) => {
      if (t === held || t.off || !t.size) return;
      const dx = t.p.x - field.x, dy = t.p.y - field.y, nx = dx - Math.max(-field.w, Math.min(field.w, dx)), ny = dy - Math.max(-field.h, Math.min(field.h, dy));
      const d = Math.hypot(nx, ny), need = t.size * 1.12 + 0.06;
      if (d >= need) return;
      // From right on top of it, out is down if it lives below, or else up.
      const [ux, uy] = d > 0.01 ? [nx / d, ny / d] : [0, t.home.y < field.y ? -1 : 1], push = (need - d) * 95 * dt;
      t.v.x += ux * push; t.v.y += uy * push;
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
      if (tall()) y = named.p.y > (1 - (view.top + view.end) / view.h) * H ? Math.min(y, view.top - label.offsetHeight - 8) : Math.max(Math.min(y, view.low - label.offsetHeight + 4), view.end + 8);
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
