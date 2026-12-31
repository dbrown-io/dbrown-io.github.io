// The seven jobs, floating round the headline. They drift, get out of the
// pointer's way, bump into each other, and can be picked up and thrown. A tap
// opens the booking form with that job chosen.
import { T, studio, mats, damp, due } from './studio.js';
import { jobs, bloom } from './jobs.js';

export async function hero(box) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  // Pinned to the window from the start, behind the words, so that it can come
  // out over the next section without being moved.
  box.parentElement.prepend(canvas);
  const { r, scene, camera, fit, pace } = studio(canvas, { fov: 26, fill: 0.05, exposure: 1.05, pixels: 4.2e6 });
  camera.position.z = 16;
  const label = box.querySelector('.job-label');
  const links = {};
  document.querySelectorAll('.job-links a').forEach((a) => { links[a.dataset.job] = a; });

  // Where each one lives, as fractions of the screen from its middle, and its
  // size. Wide screens put them round the words; tall ones use zones() below.
  const wide = { dog: [-0.76, 0.42, 1.26], photography: [0.72, 0.42, 1.2], wash: [0.78, -0.46, 1.2], printing: [-0.8, -0.42, 1.12], pc: [0.41, 0.6, 0.74], garden: [-0.4, 0.57, 0.68], tutoring: [0.02, -0.8, 0.6] };
  // A phone on its side: the words need the middle, so they keep to the two ends.
  const ends = { dog: [-0.82, 0.4, 1.1], garden: [-0.69, -0.1, 0.66], printing: [-0.84, -0.56, 1.05], photography: [0.83, 0.42, 1.05], pc: [0.7, 0.04, 0.7], wash: [0.85, -0.26, 1.05], tutoring: [0.68, -0.7, 0.62] };
  const tilt = { dog: [0.62, 0.3, 0], photography: [0.12, -0.5, 0.1], wash: [0.3, -0.75, 0.08], printing: [0.24, 0.5, 0.06], pc: [0.35, 0.55, 0.3], garden: [0.35, 0.4, -0.14], tutoring: [0.5, 0.6, 0.12] };
  // Black on black disappears, so the darkest two are a mid grey here.
  const LIFT = { tutoring: [['matt', 0x5a5a5a], ['black', 0x707070]], pc: [['matt', 0x4a4a4a], ['black', 0x5c5c5c]] };
  // One at a time, letting the page breathe in between.
  const things = [], breathe = () => new Promise((ok) => setTimeout(ok));
  for (const [i, k] of Object.keys(wide).entries()) {
    await breathe();
    const m = mats(); LIFT[k]?.forEach(([n, c]) => m[n].color.setHex(c)); const o = jobs[k](m), hold = new T.Group();
    hold.add(o); scene.add(hold);
    hold.traverse((n) => { n.userData.k = i; });
    things.push({ k, o: hold, i, p: new T.Vector3(0, 0, -6), v: new T.Vector3(), home: new T.Vector3(), rot: new T.Vector3(...tilt[k]), spin: new T.Vector3(), size: 0, want: 1, warm: 0, tint: bloom(k, m) });
  }

  /* ------------------------------------------ coming apart on the way down */
  // The hero holds still while the first screen is scrolled, and everything in
  // it flies outwards. It follows the scroll, so going back up rebuilds it.
  let gone = 0, sent = -1;
  const pieces = [];
  const h1 = box.querySelector('.toys-text h1');
  h1.innerHTML = h1.textContent.split(/([ \u00a0])/).map((w) => /^[ \u00a0]$/.test(w) ? w : `<span>${w}</span>`).join('');
  // Written on each word, not as a variable on the section, so only they restyle.
  function spread(g) {
    pieces.forEach(({ e, x, y, r }) => {
      if (!g) { e.style.translate = e.style.rotate = e.style.scale = e.style.opacity = ''; return; }
      e.style.translate = `${(x * g).toFixed(1)}px ${(y * g).toFixed(1)}px`; e.style.rotate = `${(r * g).toFixed(2)}deg`; e.style.scale = (1 + g * 0.5).toFixed(3); e.style.opacity = Math.max(0, 1.15 - g * 1.7).toFixed(3);
    });
  }
  function aim() {
    spread(0); sent = 0;
    if (!pieces.length) pieces.push(...[...h1.children, ...box.querySelectorAll('.toys-text > p, .toys-text .btn, .toys-text .vouch')].map((e) => ({ e })));
    const b = box.getBoundingClientRect(), mid = h1.getBoundingClientRect(), cx = b.left + b.width / 2, cy = mid.top + mid.height / 2;
    pieces.map((q) => q.e.getBoundingClientRect()).forEach((q, i) => {
      const x = (q.left + q.width / 2 - cx) / b.width, y = (q.top + q.height / 2 - cy) / b.height;
      Object.assign(pieces[i], { x: (x * 2.6 + (i % 2 ? 0.05 : -0.05)) * b.width, y: (y * 2.2 - 0.12) * b.height, r: x * 90 + (i % 2 ? 9 : -9) });
    });
  }
  /* ------------------------------------------ and into the cards below */
  // From the headline they run to the edges, clear of what is written next.
  // When the job cards burst out, each one jumps into its own. The canvas is
  // lifted over that section while they are out, and put away once all are in.
  const crew = document.querySelector('main .crew'), ring = crew && document.querySelector('main .jobs-list .six'), lis = ring ? [...ring.querySelectorAll('li')] : [];
  const nest = {};
  lis.forEach((li, n) => { const k = new URL(li.querySelector('a').href).searchParams.get('job'); nest[k] = { li, n }; });
  // The same angle and size as the picture in the card, from 3d/tiles.js.
  const sit = { dog: [0.4, 0.3, 0], wash: [0.32, -0.75, 0.04], printing: [0.26, -0.5, 0.03], pc: [0.3, 0.5, 0.22], garden: [0.32, 0.4, -0.05], tutoring: [0.5, 0.6, 0.08] };
  const grown = { garden: 1.16, pc: 0.92 };
  let jump = null, home = true;
  const waiting = () => !!ring && ring.classList.contains('awaiting');
  const landed = (t) => { const s = nest[t.k]; if (!s || s.li.classList.contains('in')) return; s.li.classList.add('in'); s.li.dispatchEvent(new Event('landed')); };
  function allIn() { things.forEach(landed); jump = null; if (ring) ring.classList.remove('awaiting'); }
  function hoist(up) { if (home !== !up) { home = !up; canvas.classList.toggle('above', up); } }
  const hide = { dog: [-1, 0.5], garden: [-1, -0.02], printing: [-1, -0.56], pc: [1, 0.5], wash: [1, -0.02], tutoring: [1, -0.56] };
  function edge(t, v) {
    const s = nest[t.k]; if (!s) return v.set(W * 1.4, H * 1.5, 0);
    // The nearest side, so none of them cuts across the words.
    if (flat()) return v.set(Math.sign(t.home.x) * (W + t.size * 1.6), t.home.y, 0);
    const [side, y] = hide[t.k];
    return v.set(side * (W - 0.12 * t.size), H * y, 0);
  }
  const spare = new T.Vector3(), aimAt = new T.Vector3();
  const mix = (a, b, e) => a + (b - a) * e, soft = (k) => k * k * (3 - 2 * k);
  // Where each one is drawn while the hero is coming apart.
  function away(t, b) {
    const s = nest[t.k], e = soft(Math.min(1, Math.max(0, gone * 1.9 - t.i * 0.03)));
    const o = t.o; edge(t, spare);
    o.position.set(mix(o.position.x, spare.x, e), mix(o.position.y, spare.y, e) , o.position.z + Math.sin(Math.PI * e) * 2.5);
    o.rotation.y += e * (spare.x > 0 ? -0.7 : 0.7); o.rotation.z += Math.sin(Math.PI * e) * (t.i % 2 ? 1.2 : -1.2);
    o.scale.setScalar(Math.max(0.0001, t.size * mix(1, flat() ? 1 : 0.8, e)));
    o.visible = e < 1 || !flat() && !!s;
    if (!jump || !s) return;
    const k = Math.min(1, (clock - jump - 0.04 - s.n * 0.045) / 0.46);
    if (k <= 0) return;
    if (k === 1) { o.visible = false; landed(t); return; }
    const q = s.li.querySelector('.toy').getBoundingClientRect(), g = soft(k), big = Math.min(q.height, q.width * 0.72) / 2.933 * (grown[t.k] || 1) * 2 * H / b.height;
    aimAt.set((q.left + q.width / 2 - b.left) / b.width * 2 * W - W, H - (q.top + q.height / 2 - b.top) / b.height * 2 * H, 0);
    o.visible = true;
    o.position.set(mix(o.position.x, aimAt.x, g), mix(o.position.y, aimAt.y, g) + 4 * k * (1 - k) * H * 0.3, Math.sin(Math.PI * k) * 1.6);
    const to = sit[t.k]; o.rotation.set(mix(o.rotation.x, to[0], g), mix(o.rotation.y, to[1], g) + (s.n % 2 ? -1 : 1) * Math.PI * 2 * (g - 1), mix(o.rotation.z, to[2], g));
    o.scale.setScalar(mix(o.scale.x, big, g));
  }
  if (ring) {
    const wait = () => { jump = null; lis.forEach((li) => li.classList.remove('in')); ring.classList.add('awaiting'); wake(); };
    ring.addEventListener('tied', wait);
    ring.addEventListener('burst', () => { if (!waiting()) return; if (!seen || document.documentElement.classList.contains('still')) { allIn(); tidy(); } else { jump = clock; wake(); } });
    document.addEventListener('motion', () => { if (jump && document.documentElement.classList.contains('still')) { allIn(); tidy(); } });
    if (ring.classList.contains('tied')) setTimeout(wait);
  }
  // Nothing of it is left over a page it has no business on.
  const spent = () => gone > 0.6 && !waiting();
  const tidy = () => { canvas.style.visibility = !home && (spent() || !seen) ? 'hidden' : ''; };
  const leaving = () => Math.min(1, Math.max(0, -box.parentElement.getBoundingClientRect().top / (innerHeight * 0.45)));

  let W = 1, H = 1;
  /* ------------------------------------------ phones and tablets */
  // Everything here works in screen pixels; put() and size() turn them into
  // the scene's units. None of it runs on a wide screen.
  const tall = () => camera.aspect <= 1.05;
  // On its side a phone has no ring of cards either.
  const flat = () => tall() || innerHeight <= 500;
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
    // One the cursor has not been to yet this round comes first.
    const t = queue.splice(Math.max(0, queue.findIndex((q) => !demo.seen.includes(q))), 1)[0], i = wait.i; wait = null;
    bench(t, i); t.p.copy(t.home); t.v.set(0, 0, 0);
    cast[i] = t; seat(t, i);
  }
  // After each press, one that has had its turn this round makes way.
  const stale = [0, 1, 2, 3];
  function done(t) {
    const j = cast.indexOf(t);
    if (j >= 0) stale.push(stale.splice(stale.indexOf(j), 1)[0]);
    const i = stale.find((n) => cast[n] && cast[n] !== t && demo.seen.includes(cast[n])), old = cast[i];
    if (wait || !old || old === t) return;
    bench(old, i); queue.push(old); cast[i] = null; wait = { i, t: 0.6 };
  }
  canvas.style.height = box.offsetHeight + 'px';
  function layout() {
    fit(); aim();
    H = Math.tan(camera.fov * Math.PI / 360) * 16; W = H * camera.aspect;
    if (tall()) { arrange(); return; }
    things.forEach((t) => { t.off = false; t.drift = 1; });
    const set = flat() ? ends : wide, k = Math.min(1, W / 5.6);
    things.forEach((t) => { const [x, y, s] = set[t.k]; t.want = s * k * 0.98; const room = Math.max(0, W - t.want * 1.62); t.home.set(Math.min(room, Math.max(-room, x * W)), y * H, 0); });
  }
  layout();
  // They burst out from behind the headline, already moving.
  things.forEach((t) => { if (t.off) return; t.p.copy(t.home).multiplyScalar(0.3).setZ(-2.5); t.v.copy(t.home).multiplyScalar(3); t.v.z = 8; t.spin.set(-t.home.y, t.home.x, 0).multiplyScalar(0.5); });

  const ray = new T.Raycaster(), at = new T.Vector2(), to3 = (e) => { const b = canvas.getBoundingClientRect(); at.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); return new T.Vector3(at.x * W, at.y * H, 0); };
  const hit = () => { ray.setFromCamera(at, camera); const h = ray.intersectObjects(scene.children.filter((c) => c.visible), true)[0]; return h ? things[h.object.userData.k] : null; };
  let near = null, over = null, held = null, pull = null, moved = 0, last3 = null, lastT = 0;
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
  box.addEventListener('pointerdown', () => { demo.away = clock + 1; });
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
  // It leaves whatever a real pointer is on alone, and when a real one clicks
  // or grabs it fades out, coming back a second after that is let go.
  const ghost = document.createElement('span');
  ghost.className = 'ghost'; ghost.setAttribute('aria-hidden', 'true');
  ghost.innerHTML = '<i></i><svg class="arrow" viewBox="0 0 24 24"><path d="M5 2.5v17.2l4.6-4.3 2.9 6.6 3.1-1.4-2.9-6.4h6.3z"/></svg>'
    + '<svg class="open" viewBox="0 0 24 24"><path d="M8 12.6V5.6a1.4 1.4 0 0 1 2.8 0V4.2a1.4 1.4 0 0 1 2.8 0v1a1.4 1.4 0 0 1 2.8 0v2.1a1.4 1.4 0 0 1 2.8 0v7.1c0 3.9-2.2 6.4-6 6.4-3 0-4.5-1.2-5.9-3.4L4.4 13.7c-.8-1.3.9-2.6 2-1.5z"/><path d="M10.8 5.6v5.2M13.6 5.2v5.6M16.4 7.3v3.7"/></svg>'
    + '<svg class="shut" viewBox="0 0 24 24"><path d="M7.4 11.8V9.9a1.5 1.5 0 0 1 3 0v-.7a1.5 1.5 0 0 1 3 0v.2a1.5 1.5 0 0 1 3 0v.8a1.4 1.4 0 0 1 2.8 0v4.3c0 3.7-2.2 6.1-6 6.1-3 0-4.4-1.1-5.7-3.2l-1.4-2.5c-.7-1.3.3-2.7 1.3-2.6z"/><path d="M10.4 9.9v2.2M13.4 9.4v2.6M16.4 10.2v2"/></svg>';
  box.append(ghost);
  const rnd = (a, b) => a + Math.random() * (b - a), any = (l) => l[Math.floor(Math.random() * l.length)];
  // Shapes a move can take, as [along, across] at s from 0 to 1. All of them
  // start and end at nothing, so they only ever bend the way there.
  const bends = {
    arc: (s) => [0, Math.sin(Math.PI * s)],
    late: (s) => [0, Math.sin(Math.PI * s * s)],
    wave: (s) => [0, Math.sin(2 * Math.PI * s) * 0.6],
    loop: (s) => { const q = Math.min(1, Math.max(0, (s - 0.25) / 0.5)), w = 2 * Math.PI * q * q * (3 - 2 * q); return [Math.sin(w) * 0.5, (1 - Math.cos(w)) * 0.5]; },
  };
  const CLICK = 0.24, CM = 38;
  const demo = { on: false, x: 0, y: 0, go: null, seen: [], last: null, grabs: [], away: 0 };
  let real = false;   // a real pointer is on an object
  // It goes in rounds: every object once, in a new random order each time, so
  // no side gets more of it. How it gets there and what it does are picked too.
  function plan(b) {
    if (demo.seen.length >= things.length || !demo.grabs.length) {
      demo.seen = [];
      // Each round it also picks three of them up, a different three each time.
      demo.grabs = things.map((o) => [Math.random(), o]).sort((p, q) => p[0] - q[0]).slice(0, 3).map((q) => q[1]);
    }
    const t = any(things.filter((o) => !o.off && !demo.seen.includes(o) && (demo.seen.length || o !== demo.last))) || null;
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
    // Every one gets a click or a double click.
    g.press = t ? any([1, 2]) : 0;
    g.first = rnd(0.2, 0.5); g.stay = t ? g.first + g.press * CLICK + rnd(0.7, 1.4) : rnd(0.1, 0.5);
    if (demo.grabs.includes(t)) g.take = g.first + g.press * CLICK + 0.75;
    return g;
  }
  // Where to drag it to: 1 to 3 cm off, in the picture and clear of the words.
  function haul(g, b) {
    const k = g.t.size / H * b.height / 2;
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * 7, far = rnd(CM, 3 * CM) * (i < 25 ? 1 : 0.6), x = Math.cos(a) * far, y = Math.sin(a) * far, px = demo.x + x, py = demo.y + y;
      const at = tmp.copy(g.t.p).project(camera), cx = (at.x + 1) / 2 * b.width + x, cy = (1 - at.y) / 2 * b.height + y;
      if (px < 24 || px > b.width - 44 || py < (tall() ? 66 : 14) || py > (tall() ? view.low : b.height) - 44) continue;
      if (tall() ? cy + k > view.top && cy - k < view.end : fields.some((f) => { const wx = cx / b.width * 2 * W - W, wy = H - cy / b.height * 2 * H; return Math.hypot(Math.max(0, Math.abs(wx - f.x) - f.w), Math.max(0, Math.abs(wy - f.y) - f.h)) < g.t.size * 1.05; })) continue;
      return { x0: demo.x, y0: demo.y, x, y, bow: rnd(-0.25, 0.25), time: rnd(0.55, 0.95) };
    }
    return null;
  }
  const world = (b) => new T.Vector3(demo.x / b.width * 2 * W - W, H - demo.y / b.height * 2 * H, 0);
  const letGo = () => { if (pull) { pull.v.clampLength(0, 5); pull = null; } ghost.classList.remove('press', 'grab', 'grabbing'); };
  // Picks it up with a closed hand, drags it a little, and lets it spring home.
  // True while that is going on, when the pointer leads and the object follows.
  function carry(g, b) {
    if (!g.take || g.wait < g.take - 0.3) return false;
    if (real && over === g.t) { letGo(); g.take = 0; return false; }
    if (g.wait < g.take) { ghost.classList.add('grab'); return false; }
    if (!g.haul) {
      g.haul = haul(g, b);
      if (!g.haul) { letGo(); g.take = 0; return false; }
      pull = g.t; pull.grab = world(b); pull.grip = pull.p.clone().sub(pull.grab); pull.v.set(0, 0, 0);
      ghost.classList.replace('grab', 'grabbing'); g.stay = g.take + g.haul.time + 1.1;
    }
    const h = g.haul, s = Math.min(1, Math.max(0, (g.wait - g.take - 0.12) / h.time)), e = s ** 3 * (10 - 15 * s + 6 * s * s), c = Math.sin(Math.PI * e) * h.bow;
    if (pull) {
      const x = demo.x, y = demo.y;
      demo.x = h.x0 + h.x * e - h.y * c; demo.y = h.y0 + h.y * e + h.x * c;
      pull.grab.copy(world(b));
      pull.spin.x += (demo.y - y) * 0.02; pull.spin.y += (demo.x - x) * 0.02;
      if (g.wait > g.take + 0.12 + h.time + 0.22) { letGo(); ghost.classList.add('grab'); hover(null); }
    } else if (g.wait > g.take + h.time + 0.7) ghost.classList.remove('grab');
    return true;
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
  function leave(g) {
    letGo(); if (!real) hover(null);
    if (g.t) { demo.seen.push(g.t); demo.last = g.t; if (tall()) done(g.t); }
    demo.go = null;
  }
  function show(dt) {
    if (clock < 1.5) return;
    const b = canvas.getBoundingClientRect();
    if (!demo.on) { demo.on = true; demo.x = b.width * rnd(0.3, 0.7); demo.y = b.height * 0.84; }
    // On a phone it goes behind the words and out the other side, never over a button.
    if (held) demo.away = clock + 1;
    const away = clock < demo.away || gone > 0.04;
    ghost.classList.toggle('on', !away && !(tall() && demo.y > view.top - 30 && demo.y < view.end + 4));
    if (away) { demo.go = null; letGo(); if (!held && !real) hover(null); return; }
    if (!demo.go || (demo.go.t && demo.go.t.off)) { letGo(); demo.go = plan(b); }
    const g = demo.go;
    if (carry(g, b)) {
      ghost.style.transform = `translate(${demo.x}px, ${demo.y}px)`;
      g.wait += dt;
      if (g.wait > g.stay) leave(g);
      return;
    }
    const [x, y] = spot(g, b);
    g.s = Math.min(1, g.s + dt / g.time);
    // Minimum jerk: the speed curve of a real arm, slow, quick, slow.
    const e = g.s ** 3 * (10 - 15 * g.s + 6 * g.s * g.s), [px, py] = along(g, e, x, y, g.size);
    demo.x = damp(demo.x, Math.min(b.width - 24, Math.max(8, px)), 18, dt); demo.y = damp(demo.y, Math.min(b.height - 30, Math.max(8, py)), 18, dt);
    ghost.style.transform = `translate(${demo.x}px, ${demo.y}px)`;
    if (g.s < 1) { if (g.s > 0.92 && g.t && !real) hover(g.t); return; }
    g.wait += dt;
    if (g.t && !real) hover(g.t);
    if (g.clicks < g.press && g.wait > g.first + g.clicks * CLICK) { g.clicks++; g.up = g.wait + 0.13; ghost.classList.add('press'); g.t.size *= 0.84; g.t.spin.set(rnd(-0.9, 0.9), any([-1, 1]) * rnd(3.6, 5.6), 0); }
    if (g.up && g.wait > g.up) { g.up = 0; ghost.classList.remove('press'); }
    if (g.wait > g.stay && !g.take) leave(g);
  }

  const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  let raf = 0, last = 0, clock = 0, seen = false, shown = true;
  const tmp = new T.Vector3();
  const words = [...box.querySelectorAll('.toys-text h1, .toys-text p, .toys-text .actions')], line = box.querySelector('.vouch');
  const look = { x: 0, y: 0 };
  let fields = [], checked = 0;
  function guard() {
    checked = clock + 0.5;
    const b = canvas.getBoundingClientRect(), range = document.createRange(), out = [];
    const add = (l, t, r, e) => out.push({ x: ((l + r) / 2 - b.left) / b.width * 2 * W - W, y: H - ((t + e) / 2 - b.top) / b.height * 2 * H, w: (r - l) / b.width * W, h: (e - t) / b.height * H });
    if (!tall()) words.forEach((w) => { range.selectNodeContents(w); [...range.getClientRects()].forEach((q) => { if (q.width > 8) add(q.left, q.top + q.height * 0.12, q.right, q.bottom - q.height * 0.12); }); });
    if (line) { const q = line.getBoundingClientRect(), half = Math.max(...[...line.children].map((a) => a.offsetWidth)) / 2, m = (q.left + q.right) / 2; add(m - half, q.top, m + half, q.bottom); }
    fields = out;
    // The words slide in at the start, so where they are is looked at again.
    if (tall()) { const kids = box.querySelector('.toys-text').children; view.top = kids[0].getBoundingClientRect().top - b.top; view.end = kids[kids.length - 1].getBoundingClientRect().bottom - b.top; }
  }
  const printer = things.find((t) => t.k === 'printing').o.children[0].userData;
  function step(dt) {
    clock += dt;
    gone = damp(gone, leaving(), 14, dt); if (gone < 0.001) gone = 0;
    if (Math.abs(gone - sent) > 0.0005 || !gone && sent) { sent = gone; spread(gone); box.dataset.gone = gone.toFixed(3); }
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
      if (t === held || t === pull) { tmp.copy(t.grab).add(t.grip); t.p.lerp(tmp, 1 - Math.exp(-24 * dt)); t.p.z = damp(t.p.z, 1.2, 8, dt); return; }
      const fx = Math.sin(clock * 0.5 + t.i * 1.7) * 0.12 * (t.drift ?? 1), fy = Math.cos(clock * 0.62 + t.i * 2.3) * 0.16 * (t.drift ?? 1);
      tmp.copy(t.home); tmp.x += fx; tmp.y += fy; tmp.sub(t.p);
      // A tight spring for the launch, a loose one for drifting about after.
      const fast = clock < 1.1;
      t.v.addScaledVector(tmp, (fast ? 62 : 9) * dt);
      if (near && !held && t !== over) { tmp.copy(t.p).sub(near); tmp.z = 0; const d = tmp.length(); if (d < 2.2 && d > 0.01) t.v.addScaledVector(tmp, (2.2 - d) / d * 3.2 * dt); }
      t.v.multiplyScalar(Math.exp((fast ? -12.5 : -2.7) * dt));
    });
    // A field round the words: whatever drifts or is thrown at them slides off,
    // so they can always be read. A held one may cross. On a phone the objects
    // have their own room above and below, so only the last line needs it.
    if (clock > checked && !gone) guard();
    fields.forEach((f) => things.forEach((t) => {
      if (t === held || t === pull || t.off || !t.size) return;
      const dx = t.p.x - f.x, dy = t.p.y - f.y, nx = dx - Math.max(-f.w, Math.min(f.w, dx)), ny = dy - Math.max(-f.h, Math.min(f.h, dy));
      const d = Math.hypot(nx, ny), need = t.size * 1.12 + 0.06;
      if (d >= need) return;
      // From right on top of it, out is towards where it lives.
      const far = Math.hypot(t.home.x - f.x, t.home.y - f.y) || 1, [ux, uy] = d > 0.01 ? [nx / d, ny / d] : [(t.home.x - f.x) / far, (t.home.y - f.y) / far], push = (need - d) * 95 * dt;
      t.v.x += ux * push; t.v.y += uy * push;
    }));
    if (ring) hoist(gone > 0.02);
    const frameBox = canvas.getBoundingClientRect();
    if (jump && lis.every((li) => li.classList.contains('in'))) allIn();
    // Two that overlap push each other apart.
    for (let a = 0; a < things.length; a++) for (let b = a + 1; b < things.length; b++) {
      const A = things[a], B = things[b]; if (!A.size || !B.size || A.off || B.off) continue;
      tmp.copy(A.p).sub(B.p); const d = tmp.length(), need = (A.size + B.size) * 0.98;
      if (d < need && d > 0.001 && Math.abs(A.p.z) < 2) {
        tmp.divideScalar(d); const push = (need - d) * 14 * dt;
        if (A !== held && A !== pull) A.v.addScaledVector(tmp, push * 4); if (B !== held && B !== pull) B.v.addScaledVector(tmp, -push * 4);
        if (held === A) B.spin.addScaledVector(tmp, push * 5); if (held === B) A.spin.addScaledVector(tmp, push * 5);
      }
    }
    // They turn a little to follow the pointer, and ease back when it goes.
    look.x = damp(look.x, near ? near.x / W : 0, near ? 6 : 2.4, dt); look.y = damp(look.y, near ? near.y / H : 0, near ? 6 : 2.4, dt);
    things.forEach((t) => {
      t.o.visible = !t.off || Math.abs(t.p.x) < W + t.size;
      if (t !== held && t !== pull) t.p.addScaledVector(t.v, dt);
      t.spin.multiplyScalar(Math.exp(-0.9 * dt));
      t.rot.addScaledVector(t.spin, dt);
      const [x, y, z] = tilt[t.k], calm = Math.max(0, 1 - t.spin.length());
      // Back to its best side, by the short way round.
      ['x', 'y', 'z'].forEach((c, i) => { const want = [x, y, z][i], off = Math.atan2(Math.sin(t.rot[c] - want), Math.cos(t.rot[c] - want)); t.rot[c] -= off * (1 - Math.exp(-1.6 * calm * dt)); });
      t.o.position.copy(t.p);
      t.o.scale.setScalar(Math.max(0.0001, t.size));
      t.o.rotation.set(t.rot.x + Math.sin(clock * 0.45 + t.i) * 0.09 - look.y * 0.1, t.rot.y + Math.sin(clock * 0.35 + t.i * 2) * 0.16 + look.x * 0.16, t.rot.z);
      if (gone) away(t, frameBox);
    });
    const named = over;
    if (named) {
      const s = named.p.clone().add(new T.Vector3(0, -named.size * 1.12, 0)).project(camera), b = canvas.getBoundingClientRect(), half = label.offsetWidth / 2 + 12;
      // Clear of the pause button in the corner.
      const x = Math.min(b.width - half - (tall() && named.p.y < 0 ? 58 : 0), Math.max(half, (s.x + 1) / 2 * b.width));
      let y = Math.min(b.height - (tall() ? 130 : 56), (1 - s.y) / 2 * b.height);
      // On a phone it stays on its own side of the words.
      if (tall()) y = named.p.y > (1 - (view.top + view.end) / view.h) * H ? Math.min(y, view.top - label.offsetHeight - 8) : Math.max(Math.min(y, view.low - label.offsetHeight + 4), view.end + 8);
      label.style.transform = `translate(${x}px, ${y}px) translate(-50%, 0)`;
    }
  }
  function frame(now) {
    raf = 0;
    if (!seen || document.hidden || rest()) return;
    if (spent() && Math.abs(leaving() - gone) < 0.002) { tidy(); return; }
    raf = requestAnimationFrame(frame);
    if (!due(now, last)) return;
    const dt = Math.min(Math.max(0, now - last) / 1000, 0.05); last = now;
    pace(dt); step(dt); show(dt); tidy();
    // On a phone they are all out of sight for a while, and then nothing is drawn.
    const any = things.some((t) => t.o.visible); if (any || shown) r.render(scene, camera); shown = any;
  }
  // Paused, it holds the picture it had. The opening is always let finish.
  const rest = () => clock > 2.5 && Math.abs(leaving() - gone) < 0.002 && document.documentElement.classList.contains('still');
  function wake() { if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  // The shaders are made ready off to one side, so the first frame is not held up.
  try { await r.compileAsync(scene, camera); } catch (e) { /* the first frame does it */ }
  seen = true;
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; if (!seen && jump) allIn(); tidy(); wake(); }).observe(box);
  document.addEventListener('visibilitychange', wake); document.addEventListener('motion', wake); addEventListener('scroll', wake, { passive: true });
  new ResizeObserver(() => { if (canvas.clientWidth) { canvas.style.height = box.offsetHeight + 'px'; layout(); wake(); } }).observe(box);
  wake();
  canvas.classList.add('on');
}
