// The job pictures on Services and Experience, brought to life: each object
// does its job as it scrolls in, and again when it is pointed at, and leans
// towards the pointer. One hidden renderer draws them all, one at a time and
// only while something moves; every tile keeps its picture until then. A tile
// that names several objects shows them in turn while it is on screen.
import { T, studio, mats, mesh, slab, damp, due, asleep } from './studio.js';
import { jobs, bloom } from './jobs.js';

const S = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const out = (t) => 1 - Math.pow(1 - Math.min(1, t), 3);
const spring = (t) => (t <= 0 ? 0 : 1 - Math.exp(-5.5 * t) * Math.cos(9 * t));
const tilt = { dog: [0.4, 0.3, 0], wash: [0.32, -0.75, 0.04], printing: [0.26, -0.5, 0.03], pc: [0.3, 0.5, 0.22], garden: [0.32, 0.4, -0.05], tutoring: [0.5, 0.6, 0.08], filming: [0.1, -0.3, 0] };

// How each one acts it out. t is seconds since it started; true when finished.
const act = {
  // Thrown: two bounces, each lower than the last, turning as it goes.
  dog(o, t) {
    const { ball, lead } = o.job.userData, hop = (a, d, h) => { const u = (t - a) / d; return u > 0 && u < 1 ? 4 * u * (1 - u) * h : 0; }, hit = (a) => (t > a ? Math.exp(-11 * (t - a)) * Math.cos(20 * (t - a)) : 0);
    const flat = 0.13 * hit(0.8) + 0.06 * hit(1.3); ball.scale.set(1 + flat * 0.5, 1 - flat, 1 + flat * 0.5).multiplyScalar(0.76);
    ball.position.y = hop(0.08, 0.72, 0.8) + hop(0.8, 0.5, 0.32) - flat * 0.6;
    ball.rotation.set(0, 0, -out(t / 1.7) * Math.PI * 2);
    // The lead jumps a little as the ball lands.
    lead.position.y = Math.abs(hit(0.8)) * 0.05 * (t > 0.8 ? 1 : 0); return t > 2;
  },
  wash(o, t) { const k = out(t / 1.1), x = (1 - k) * -1.3; o.move.position.x = x; o.job.userData.wheels.forEach((w) => { w.rotation.z = -x / 0.27; }); o.job.rotation.z = S(1.05, 1.3, t) * (1 - S(1.3, 1.75, t)) * -0.05; return t > 1.8; },
  tutoring(o, t) { const u = Math.min(1, t / 1.25); o.move.position.y = 4 * u * (1 - u) * 0.62 - 0.1; o.job.rotation.set(-u * Math.PI * 2, u * Math.PI * 2, 0); const land = t - 1.25; o.move.scale.y = land > 0 ? 1 - 0.13 * Math.exp(-7 * land) * Math.cos(16 * land) : 1; return t > 2; },
  // The top third unwinds, then is printed again, smoothly.
  printing(o, t) { const u = t < 0.9 ? 1 - S(0.1, 0.9, t) * 0.32 : 0.68 + Math.min(1, (t - 0.9) / 5) * 0.32; o.job.userData.run(u, 1 - S(0, 0.5, t) + S(5.9, 6.7, t)); return t > 6.8; },
  // The light flickers on, the phone finds the speaker, and the script rolls.
  filming(o, t) {
    const u = o.job.userData, on = t < 0.25 ? 0 : t < 0.33 ? 0.8 : t < 0.45 ? 0.2 : S(0.45, 0.8, t) * 0.8 + 0.2;
    u.glow.color.setScalar(0.42 + 0.58 * on); u.yaw = -0.5 * S(0.2, 0.7, t) + 0.8 * S(0.9, 1.6, t); u.nod = 0.06 * Math.sin(S(1.6, 2.1, t) * Math.PI);
    u.page.offset.y = 0.655 * (1 - S(1.8, 7.6, t) * 0.8); u.light.scale.setScalar(t > 1.7 && t < 7.6 && Math.sin((t - 1.7) * 6) < 0 ? 0.3 : 1.15); return t > 7.8;
  },
  garden(o, t) { const u = o.job.userData; u.plant.scale.set(1, Math.max(0.001, spring(t * 0.9)), 1); u.leaves.forEach((l, i) => { const k = Math.max(0.001, spring(t - 0.45 - i * 0.16)); l.scale.set(...l.userData.s.map((v) => v * k)); }); return t > 2.2; },
  pc(o, t) { const k = S(0.15, 0.75, t); o.job.position.y = 0.16 + (1 - k) * 0.95 - S(0.85, 0.98, t) * 0.22; o.slot.position.y = -0.42 - Math.sin(S(0.85, 1.25, t) * Math.PI) * 0.05; return t > 1.4; }
};

// rest, if given, is waited for between the heavy steps, so none of it lands in
// the middle of a scroll.
export async function tiles(pics, rest) {
  const hidden = document.createElement('canvas');
  // Drawn no bigger than the widest card shows it: six of these can move at once.
  const widest = Math.min(500, Math.ceil(Math.max(0, ...pics.map((i) => i.clientWidth)) * 1.12) || 400), sharp = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
  Object.defineProperty(hidden, 'clientWidth', { value: widest }); Object.defineProperty(hidden, 'clientHeight', { value: Math.round(widest * 0.72) });
  const { r, scene, camera, fit } = studio(hidden, { fov: 24, fill: 0.5 });
  camera.position.z = 6.9; fit();
  const all = [];
  let raf = 0, last = 0;
  for (const img of pics) {
    if (rest) await rest();
    const c = document.createElement('canvas'); c.className = img.className; c.width = Math.round((img.clientWidth * 1.12 || widest) * sharp); c.height = Math.round(c.width * 0.72); c.setAttribute('aria-hidden', 'true');
    const names = img.dataset.toy.split(' '), set = { img, c, ctx: c.getContext('2d'), live: false, at: 0, list: [], seen: false };
    all.push(...(set.list = names.map((k) => {
    const m = mats(), o = { k, m, img, set, t: -1, x: 0, y: 0, gx: 0, gy: 0, a: names[0] === k ? 1 : 0, wait: 0 };
    o.job = jobs[k](m); if (k === 'garden') o.job.scale.multiplyScalar(1.16); o.tint = bloom(k, m); o.warm = 0; o.rest = !!img.closest('.six') && matchMedia('(hover: hover)').matches; o.move = new T.Group(); o.root = new T.Group(); o.move.add(o.job); o.root.add(o.move); o.root.visible = false; scene.add(o.root);
    if (k === 'pc') { o.slot = new T.Group(); o.slot.add(mesh(slab(2.86, 0.2, 0.3, 0.04, 0.02), m.matt)); for (const s of [-1, 1]) o.slot.add(mesh(slab(0.16, 0.42, 0.22, 0.04, 0.02), m.white, s * 1.38, 0.13)); o.move.add(o.slot); o.move.scale.setScalar(0.92); o.job.position.y = -0.06; o.slot.position.y = -0.42; }
    const tile = img.closest('.tile');
    if (k === 'filming') document.addEventListener('pointermove', (e) => {
      // The phone keeps the pointer in frame wherever it is on the page.
      if (e.pointerType !== 'mouse' || set.gone || o.t >= 0 || !o.woke || !tile.isConnected || document.documentElement.classList.contains('still')) return;
      const b = set.c.getBoundingClientRect(), to = (v) => Math.max(-1, Math.min(1, v));
      o.gx = to((e.clientX - b.left - b.width / 2) / (innerWidth * 0.45)); o.gy = to((e.clientY - b.top - b.height / 2) / (innerHeight * 0.6)); wake();
    }, { passive: true });
    else tile.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const b = tile.getBoundingClientRect(); o.gx = (e.clientX - b.left) / b.width * 2 - 1; o.gy = (e.clientY - b.top) / b.height * 2 - 1; wake(); });
    tile.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; o.over = true; if (o.t < 0) o.t = 0; wake(); });
    tile.addEventListener('pointerleave', () => { o.over = false; if (k !== 'filming') o.gx = o.gy = 0; wake(); });
    tile.addEventListener('focusin', () => { o.over = true; if (o.t < 0) o.t = 0; wake(); });
    tile.addEventListener('focusout', () => { o.over = false; wake(); });
    return o;
    })));
  }
  // Every shader is ready before the first one is asked to move.
  if (rest) { await rest(); all.forEach((o) => { o.root.visible = true; }); try { await r.compileAsync(scene, camera); } catch (e) { /* it is done on the first draw instead */ } all.forEach((o) => { o.root.visible = false; }); await rest(); all.forEach((o) => { o.root.visible = true; }); r.render(scene, camera); all.forEach((o) => { o.root.visible = false; }); }
  function draw(o) {
    const [a, b, c] = tilt[o.k], u = o.job.userData;
    // The filming set-up stands still and only the phone turns.
    if (u.head) { o.root.rotation.set(a, b, c); u.head.rotation.set(u.nod + o.y * 0.22, u.yaw + o.x * 0.6, 0); }
    else o.root.rotation.set(a + o.y * 0.22, b + o.x * 0.5, c);
    o.root.visible = true; r.render(scene, camera); o.root.visible = false;
    const { ctx, c: view, img } = o.set;
    ctx.globalAlpha = o.a; ctx.clearRect(0, 0, view.width, view.height); ctx.drawImage(hidden, 0, 0, view.width, view.height);
    if (!o.set.live) { o.set.live = true; img.replaceWith(view); }
  }
  function frame(now) {
    if (asleep()) { raf = 0; return; }
    if (!due(now, last)) { raf = requestAnimationFrame(frame); return; }
    raf = 0; const dt = Math.min(Math.max(0, now - last) / 1000, 0.05); last = now; let more = false;
    all.forEach((o) => {
      if (o.set.list[o.set.at] !== o || o.set.gone) return;
      // Its turn is over a moment after it has finished, unless it is pointed at.
      if (o.set.list.length > 1 && !document.documentElement.classList.contains('still') && o.set.seen && o.t < 0 && o.woke) {
        if (!o.over) o.wait += dt;
        if (o.wait > 1.5) o.a = Math.max(0, o.a - dt / 0.3);
        if (o.a === 0) { o.wait = 0; o.warm = 0; o.set.at = (o.set.at + 1) % o.set.list.length; const n = o.set.list[o.set.at]; n.t = 0; n.a = 0; more = true; draw(o); return; }
        more = true;
        if (o.wait > 1.5) { draw(o); return; }
      } else o.a = Math.min(1, o.a + dt / 0.3);
      const turning = Math.abs(o.gx - o.x) + Math.abs(o.gy - o.y) > 0.004;
      // On Home the colour is only there while it is pointed at.
      const to = o.rest && !o.over ? 0 : 1, cold = o.woke && Math.abs(to - o.warm) > 0.01;
      if (o.t < 0 && !turning && !cold) return;
      // Doing its job, it comes into its own colour.
      o.woke = true; o.warm = damp(o.warm, to, o.rest ? 5 : 2.2, dt); o.tint(o.warm);
      o.x = damp(o.x, o.gx, 7, dt); o.y = damp(o.y, o.gy, 7, dt);
      if (o.t >= 0) { const end = act[o.k](o, o.t); o.t = end ? -1 : o.t + dt; }
      draw(o); more = true;
    });
    if (more && !asleep()) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && !asleep()) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', wake); document.addEventListener('motion', wake);
  // One that is off screen holds its place until it is back.
  const on = new IntersectionObserver((es) => { es.forEach((e) => { all.forEach((o) => { if (o.tile === e.target) o.set.gone = !e.isIntersecting; }); }); wake(); });
  const io = new IntersectionObserver((es) => es.forEach((e) => { const { set } = all.find((x) => x.tile === e.target), many = set.list.length > 1, o = set.list[set.at];
    set.seen = e.isIntersecting; if (!e.isIntersecting) return; if (!many) io.unobserve(e.target); else if (o.woke) { wake(); return; } 
    // On Home it waits for the object from the headline to land in the card.
    const li = o.tile.closest('.awaiting li:not(.in)'), start = () => setTimeout(() => { if (o.t < 0) { o.t = 0; wake(); } }, 250);
    if (li) li.addEventListener('landed', start, { once: true }); else start(); }), { threshold: 0.45 });
  all.forEach((o) => { o.tile = o.img.closest('.tile'); on.observe(o.tile); if (!o.rest) io.observe(o.tile); });
}
