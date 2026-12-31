// The homelab, putting itself together as the page is scrolled. The two
// brackets are David's own CAD files from the homelab repo; everything else is
// built to the real sizes. One unit is 10cm.
import { T, studio, mats, mesh, slab, cyl, tube, damp, due, asleep } from './studio.js';

const S = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const L = 3.04, D = 2.12, THICK = 0.149, FOOT = 0.05, PORT = 0.002;

// Light rolling across the lid, painted, because a flat sheet reflects one tone.
function sheen() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 256, 256, 0);
  [[0, '#8e8e8e'], [0.35, '#c9c9c9'], [0.52, '#fff'], [0.66, '#d6d6d6'], [1, '#9c9c9c']].forEach(([o, k]) => g.addColorStop(o, k));
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.repeat.set(1 / 3.2, 1 / 2.3); t.offset.set(0.5, 0.5); return t;
}

// A rounded rectangle carried through a list of [height, inset] steps, capped at
// both ends. It is how both halves of the laptop get their soft edges.
function shell(steps) {
  const pos = [], uv = [], idx = [], C = 14, n = 4 * (C + 1);
  const ring = ([x, i]) => {
    const h = L / 2 - i, d = D / 2 - i, R = Math.max(0.02, 0.1 - i * 0.5);
    [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([u, v, q]) => { for (let k = 0; k <= C; k++) { const t = (q + k / C) * Math.PI / 2, z = u * (h - R) + Math.cos(t) * R, y = v * (d - R) + Math.sin(t) * R; pos.push(x, y, z); uv.push(z, y); } });
  };
  steps.forEach(ring);
  for (let s = 0; s < steps.length - 1; s++) for (let k = 0; k < n; k++) { const a = s * n + k, b = s * n + (k + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  [steps[0], steps[steps.length - 1]].forEach((e, j) => { const o = pos.length / 3; ring(e); for (let k = 1; k < n - 1; k++) idx.push(o, ...(j ? [o + k, o + k + 1] : [o + k + 1, o + k])); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// The outline on the lid, in a 24 by 24 box, centred, the right way up.
function apple() {
  const cut = (x, y, d) => {
    const s = new T.Shape(), n = d.match(/-?\d*\.?\d+/g).map(Number); s.moveTo(x - 12, 12 - y);
    for (let i = 0; i < n.length; i += 6) { const q = [0, 2, 4].flatMap((k) => [x + n[i + k] - 12, 12 - y - n[i + k + 1]]); s.bezierCurveTo(...q); x += n[i + 4]; y += n[i + 5]; }
    return s;
  };
  return [cut(12.152, 6.896, '-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09'),
    cut(15.53, 3.83, '.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701')];
}

async function brackets() {
  const b = Uint8Array.from(atob((await import('./brackets.js')).default), (c) => c.charCodeAt(0)).buffer, v = new DataView(b), out = [];
  let o = 0;
  for (let k = 0; k < 2; k++) {
    const n = v.getUint32(o, true), f = v.getUint32(o + 4, true); o += 8;
    const p = new Uint16Array(b, o, n * 3); o += n * 6;
    const i = new Uint16Array(b, o, f); o += f * 2; o += -o & 3;
    const a = new Float32Array(f * 3);
    for (let j = 0; j < f; j++) for (let c = 0; c < 3; c++) a[j * 3 + c] = p[i[j] * 3 + c] / 10000;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); g.computeVertexNormals(); out.push(g);
  }
  return out;
}

export async function homelab(section, built) {
  const canvas = section.querySelector('canvas'), steps = [...section.querySelectorAll('.step')];
  const [fanB, endB] = await brackets();
  const { r, scene, camera, fit, pace } = studio(canvas, { fov: 26, fill: 0.3, exposure: 1.1 });
  r.localClippingEnabled = true;
  r.shadowMap.enabled = true; r.shadowMap.type = T.VSMShadowMap;
  const m = mats(), world = new T.Group(); scene.add(world);
  const sun = new T.DirectionalLight(0xffffff, 1.1); sun.position.set(-2.4, 7, 3.4); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 14; sun.shadow.blurSamples = 20; sun.shadow.bias = -0.0006;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 14 }); scene.add(sun);
  const floor = mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; world.add(floor);

  /* the laptop, shut, on its edge: x is up through the lid, y runs from the
     front edge to the hinge, z along the length */
  const mac = new T.Group(), alu = new T.MeshPhysicalMaterial({ color: 0x9b9b9d, metalness: 1, roughness: 0.36, map: sheen() }), top = THICK / 2;
  mac.add(mesh(shell([[top, 0.012], [top - 0.003, 0.004], [top - 0.009, 0], [top - 0.041, 0], [top - 0.044, 0.003]]), alu));
  // The base has straight sides for the ports, then curves in underneath.
  const under = [...Array(9)].map((_, i) => { const q = i / 8 * Math.PI / 2; return [-top + 0.042 * (1 - Math.sin(q)), 0.17 * (1 - Math.cos(q))]; });
  mac.add(mesh(shell([[top - 0.051, 0.003], [top - 0.054, 0], ...under]), alu));
  mac.add(mesh(new T.BoxGeometry(0.03, D - 0.08, L - 0.08), m.matt, top - 0.047, 0, 0));
  mac.add(mesh(slab(L * 0.79, 0.034, 0.05, 0.015, 0.004), m.matt, top - 0.05, D / 2 - 0.02, 0));
  mac.children[3].rotation.set(0, Math.PI / 2, 0); mac.children[3].geometry.rotateX(Math.PI / 2);
  // The scoop for a thumb, in the middle of the front edge.
  mac.add(mesh(new T.BoxGeometry(0.018, 0.012, 0.46), m.matt, top - 0.056, -D / 2 + 0.004, 0));
  // The logo is a black mirror. Its leaf points at the front edge, so with the
  // hinge up it hangs upside down, as it does on the real one.
  const logo = new T.ExtrudeGeometry(apple(), { depth: 0.0015, bevelEnabled: false, curveSegments: 24 });
  logo.scale(0.0178, 0.0178, 1); logo.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(0, -1, 0), new T.Vector3(1, 0, 0)));
  mac.add(mesh(logo, new T.MeshPhysicalMaterial({ color: 0x17171a, metalness: 1, roughness: 0.1 }), top, 0, 0));
  // Underneath: four round feet and the screws.
  for (const y of [-0.76, 0.76]) for (const z of [-1.2, 1.2]) { const f = mesh(cyl(0.075, 0.085, 0.024), m.matt, -top - 0.008, y, z); f.rotation.z = Math.PI / 2; mac.add(f); }
  for (const [y, z] of [[0.86, -1.32], [0.86, 1.32], [0.86, -0.4], [0.86, 0.4], [-0.86, -1.32], [-0.86, 1.32]]) { const f = mesh(cyl(0.018, 0.018, 0.006, 16), m.metal, -top, y, z); f.rotation.z = Math.PI / 2; mac.add(f); }
  // Two USB-C ports at each end, up by the hinge, clear of the brackets. Each
  // is a dark slot with a bright rim and a tongue down the middle.
  for (const y of [0.6, 0.8]) for (const e of [1, -1]) {
    mac.add(mesh(slab(0.034, 0.098, 0.006, 0.0165, 0.001), m.metal, PORT, y, e * L / 2), mesh(slab(0.026, 0.09, 0.009, 0.0125, 0.001), m.matt, PORT, y, e * L / 2), mesh(new T.BoxGeometry(0.006, 0.066, 0.011), m.grey, PORT, y, e * L / 2));
  }
  // And the headphone jack, on the right-hand end only, between them and the hinge.
  for (const [q, mat, d] of [[0.0235, m.metal, 0.006], [0.0185, m.matt, 0.009]]) { const j = mesh(cyl(q, q, d, 24), mat, PORT, 0.925, -L / 2); j.rotation.x = Math.PI / 2; mac.add(j); }
  world.add(mac);

  /* the brackets, printed from the bottom up */
  const cut = new T.Plane(new T.Vector3(0, -1, 0), 0);
  const pla = new T.MeshPhysicalMaterial({ color: 0x1a1a1a, roughness: 0.62, side: T.DoubleSide, clippingPlanes: [cut], clipShadows: true });
  const fanBr = mesh(fanB, pla, 0.6, 0, -L / 2 + 0.34), endBr = mesh(endB, pla, 0.4275, 0, L / 2 + 0.05); fanBr.rotation.y = endBr.rotation.y = Math.PI; world.add(fanBr, endBr);

  /* a 12cm fan */
  const fan = new T.Group(), hole = new T.Path(), fr = new T.Shape();
  fr.moveTo(-0.6, -0.6); fr.lineTo(0.6, -0.6); fr.lineTo(0.6, 0.6); fr.lineTo(-0.6, 0.6); hole.absarc(0, 0, 0.565, 0, Math.PI * 2, true); fr.holes.push(hole);
  const frame3 = new T.ExtrudeGeometry(fr, { depth: 0.25, bevelEnabled: false, curveSegments: 40 }); frame3.translate(0, 0, -0.125);
  fan.add(mesh(frame3, m.matt));
  const rotor = new T.Group(); const hub = mesh(cyl(0.2, 0.2, 0.2), m.black); hub.rotation.x = Math.PI / 2; rotor.add(hub);
  for (let i = 0; i < 5; i++) {
    const g = new T.PlaneGeometry(1, 1, 10, 6), a = g.attributes.position;
    for (let j = 0; j < a.count; j++) { const u = a.getX(j) + 0.5, v = a.getY(j), R = 0.18 + u * 0.37, th = v * 1.05 + u * 0.35; a.setXYZ(j, Math.cos(th) * R, Math.sin(th) * R, v * 0.17); }
    g.computeVertexNormals(); const b = mesh(g, m.blade || (m.blade = Object.assign(m.black.clone(), { side: T.DoubleSide }))); b.rotation.z = i / 5 * Math.PI * 2; rotor.add(b);
  }
  for (let i = 0; i < 4; i++) { const s = mesh(new T.BoxGeometry(0.42, 0.04, 0.03), m.matt, 0, 0, -0.1); s.position.set(Math.cos(i * 1.571 + 0.4) * 0.37, Math.sin(i * 1.571 + 0.4) * 0.37, -0.11); s.rotation.z = i * 1.571 + 0.4; fan.add(s); }
  // Four bolts through the fan into the bracket's frame.
  const bolts = [-0.525, 0.525].flatMap((x) => [-0.525, 0.525].map((y) => { const b = new T.Group(), head = mesh(cyl(0.042, 0.042, 0.03, 24), m.metal, 0, 0, -0.14), rod = mesh(cyl(0.02, 0.02, 0.34, 16), m.metal), nut = mesh(cyl(0.045, 0.045, 0.035, 6), m.metal, 0, 0, 0.195); head.rotation.x = rod.rotation.x = nut.rotation.x = Math.PI / 2; b.add(head, rod); b.position.set(x, y, 0); fan.add(b); nut.position.x = x; nut.position.y = y; fan.add(nut); return { b, nut }; }));
  fan.add(rotor); world.add(fan);

  /* air, along both faces of the laptop */
  const N = 46, air = new T.InstancedMesh(new T.BoxGeometry(0.007, 0.007, 1), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4 }), N), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), K = new T.Vector3();
  const gust = [...Array(N)].map((_, i) => ({ x: (i % 2 ? 1 : -1) * (0.13 + (i * 7 % 11) / 11 * 0.34), y: 0.15 + (i * 5 % 13) / 13 * 0.95, o: i * 0.618 % 1, s: 0.75 + (i * 3 % 7) / 14 })); world.add(air);

  /* switch, charger, cables */
  const box = new T.Group(); box.add(mesh(slab(1.0, 0.24, 0.62, 0.05, 0.03), m.black));
  const lamps = [];
  for (let i = 0; i < 5; i++) { box.add(mesh(slab(0.13, 0.12, 0.02, 0.012, 0.004), m.grey, -0.32 + i * 0.16, -0.02, 0.31)); const l = mesh(new T.CircleGeometry(0.013, 12), new T.MeshBasicMaterial({ color: 0x333333 }), -0.32 + i * 0.16, 0.078, 0.3135); lamps.push(l); box.add(l); }
  const chg = mesh(slab(1.0, 0.36, 0.72, 0.09, 0.04), m.white); world.add(box, chg);
  // Plugs and leads. Each lead starts at its box and is drawn towards the far end.
  const plug = (mat, w, h, d) => { const g = new T.Group(); g.add(mesh(slab(w, h, d, Math.min(w, h) * 0.35, 0.012), mat, 0, 0, d / 2)); const s = mesh(cyl(0.024, 0.036, 0.12, 20), mat, 0, 0, d + 0.05); s.rotation.x = Math.PI / 2; g.add(s); world.add(g); return g; };
  const put = (g, x, y, z, turn = 0) => { g.position.set(x, y, z); g.rotation.y = turn; return g; };
  const HIGH = FOOT + D / 2 + 0.8, LOW = FOOT + D / 2 + 0.6, END = L / 2;
  const step = mesh(slab(0.34, 0.1, 0.52, 0.03, 0.012), m.black, 0.98, 0.06, -1.02); world.add(step);
  for (const x of [-0.3, -0.1, 0.1, 0.3]) chg.add(mesh(slab(0.1, 0.045, 0.02, 0.02, 0.004), m.matt, x, 0, 0.36));
  // The network runs in blue, the one colour in the picture.
  const blue = m.matt.clone(); blue.color.setHex(0x2f69a8);
  const leads = [
    // power: charger to laptop
    { a: put(plug(m.white, 0.12, 0.065, 0.2), 1.2, 0.185, 0.37), b: put(plug(m.white, 0.065, 0.12, 0.2), PORT, HIGH, END), g: tube([[1.2, 0.185, 0.68], [1.02, 0.07, 0.98], [0.72, 0.04, 1.6], [0.5, 0.12, 2.25], [0.2, 0.95, 2.55], [0, HIGH - 0.12, 2.2], [PORT, HIGH, END + 0.3]], 0.026, 120), m: m.white },
    // network: switch to the adapter in the laptop's other port
    { a: put(plug(m.grey, 0.115, 0.09, 0.17), 1.34, 0.105, 1.41), b: put(plug(m.black, 0.1, 0.17, 0.42), PORT, LOW, END), g: tube([[1.34, 0.105, 1.68], [1.32, 0.05, 2.05], [1.02, 0.04, 2.5], [0.5, 0.2, 2.85], [0.14, 0.95, 2.85], [-0.01, LOW - 0.1, 2.4], [PORT, LOW, END + 0.52]], 0.028, 120), m: blue },
    // network: switch to the rest of the house
    { a: put(plug(m.grey, 0.115, 0.09, 0.17), 1.66, 0.105, 1.41), g: tube([[1.66, 0.105, 1.68], [1.8, 0.05, 2.0], [2.4, 0.04, 2.3], [3.4, 0.04, 2.1], [5.5, 0.04, 2.6]], 0.028, 70), m: blue },
    // mains
    { a: put(plug(m.white, 0.18, 0.12, 0.2), 2.0, 0.185, -0.1, Math.PI / 2), g: tube([[2.3, 0.185, -0.1], [2.6, 0.05, -0.25], [3.4, 0.04, -0.4], [5.5, 0.04, -1.2]], 0.03, 60), m: m.white },
    // the fan's supply: charger, 5V to 12V converter, fan
    { a: put(plug(m.black, 0.12, 0.065, 0.16), 1.3, 0.185, -0.37, Math.PI), g: tube([[1.3, 0.185, -0.62], [1.16, 0.06, -0.78], [1.0, 0.06, -0.86], [0.98, 0.06, -1.1], [0.95, 0.04, -1.4], [0.78, 0.04, -1.66], [0.6, 0.1, -1.7]], 0.016, 80), m: m.matt }
  ].map((l) => { const w = mesh(l.g, l.m); w.userData.n = l.g.index.count; world.add(w); return Object.assign(l, { w }); });
  world.traverse((n) => { if (n.isMesh && n !== floor && n !== air) { n.castShadow = true; n.receiveShadow = true; } });

  /* Camera for each step: angle round, height, distance, what it looks at. */
  const shots = [[0.95, 0.3, 9.4, 0.95], [-0.75, 0.5, 9.4, 0.5], [-2.35, 0.34, 9.6, 0.85], [0.86, 0.5, 11.2, 0.55], [0.56, 0.34, 11.8, 0.7]];
  let cam = shots[0].slice(), p = 0, shown = -1, target = 0, turn = 0, vturn = 0, tip = 0, clock = 0, raf = 0, last = 0, seen = false, grip = null;

  // Names for the real parts, once it is all together.
  const stage = (section.querySelector('.stage') || section), at = new T.Vector3();
  const tags = [['2016 MacBook Pro', 0, 2.3, 0], ['Arctic P12 Pro fan', 0.75, 1.3, -L / 2 - 0.2], ['My brackets', 0.3, -0.12, L / 2 + 0.75], ['Network switch', 1.6, 0.36, 1.25], ['200W charger', 1.75, 0.52, 0]].map(([text, x, y, z], i) => {
    const e = document.createElement('span'); e.className = 'part'; e.textContent = text; e.setAttribute('aria-hidden', 'true'); e.style.setProperty('--i', i); stage.append(e);
    return { place(on) { e.classList.toggle('on', on); if (!on) return; at.set(x, y, z).project(camera); const w = canvas.clientWidth, half = e.offsetWidth / 2 + 12; e.style.transform = `translate(${Math.min(w - half, Math.max(half, (at.x + 1) / 2 * w))}px, ${(1 - at.y) / 2 * canvas.clientHeight}px) translate(-50%, -100%)`; } };
  });

  // On a tall screen the model gets the space between the longest step and the tabs.
  const room = { far: 1.62, up: -0.12 };
  function clear() {
    if (built) return;
    const h = canvas.clientHeight || 1, end = Math.max(...steps.map((s) => s.offsetTop + s.offsetHeight)) + 14, free = Math.max(0.24, (h - 84 - end) / h);
    room.far = Math.max(1.62, 0.74 / free); room.up = 0.5 - (end / h + free / 2);
  }
  function measure() { if (!section.isConnected || section.closest('.leaving')) return; if (built) { target = shots.length - 1; return; } const b = section.getBoundingClientRect(); target = Math.min(1, Math.max(0, -b.top / (b.height - innerHeight))) * (shots.length - 1); }
  function pose(dt) {
    clock += dt; p = damp(p, target, 7, dt);
    const i = Math.max(0, Math.min(shots.length - 2, Math.floor(p))), k = S(0.15, 0.85, p - i), now = p < 0.6 ? 0 : p < 2.55 ? 1 : 2;
    if (now !== shown) { shown = now; steps.forEach((s, j) => s.classList.toggle('on', j === now)); }
    section.classList.toggle('can-turn', p > 3.5);
    cam = shots[i].map((a, j) => a + (shots[i + 1][j] - a) * k);
    const small = camera.aspect < 1 && !built, free = S(3.5, 4, p);
    if (!grip) { turn += vturn * dt; vturn *= Math.exp(-2.6 * dt); if (free < 0.5) { turn = damp(turn, 0, 5, dt); tip = damp(tip, 0, 5, dt); } }
    const th = cam[0] + turn + Math.sin(clock * 0.25) * 0.05, el = Math.min(1.3, Math.max(0.08, cam[1] + tip)), d = cam[2] * (built ? 0.92 : small ? room.far : 1);
    camera.position.set(Math.sin(th) * Math.cos(el) * d, cam[3] + Math.sin(el) * d, Math.cos(th) * Math.cos(el) * d);
    camera.lookAt(0, cam[3], 0);
    // The words sit on the left on a wide screen and on top on a tall one.
    camera.setViewOffset(1000, 1000 / camera.aspect, small || built ? 0 : -190, built ? 0 : small ? room.up * 1000 / camera.aspect : 0, 1000, 1000 / camera.aspect);

    const sit = S(1.1, 1.7, p), float = 1 - sit;
    // It clears the shot upwards, or sideways on a phone, where the words are above.
    const away = S(0.12, 0.72, p) * float;
    mac.position.set(small ? Math.cos(th) * away * 7 : 0, FOOT + D / 2 + float * (0.32 + Math.sin(clock * 0.9) * 0.05) + away * (small ? 0.3 : 4.2), small ? -Math.sin(th) * away * 7 : 0);
    mac.visible = away < 0.9;   // out of shot, and its shadow with it
    mac.rotation.set(0, float * (0.35 + Math.sin(clock * 0.4) * 0.12), float * -0.22);
    const print = S(0.28, 0.95, p), y = print * 1.24;
    cut.constant = y; fanBr.visible = print > 0.005; endBr.visible = fanBr.visible;
    const f = S(1.35, 1.95, p); fan.visible = f > 0.002; fan.position.set(0, 0.6 + S(0.55, 0, f) * 1.5, -L / 2 - 0.19 - (1 - f) * 1.1); fan.rotation.z = S(0.7, 0, f) * 0.8;
    const bolt = S(1.86, 2.1, p); bolts.forEach(({ b, nut }, j) => { b.visible = nut.visible = bolt > 0.01; b.position.z = -(1 - bolt) * 0.5; b.rotation.z = (1 - bolt) * 14 * (j % 2 ? 1 : -1); nut.position.z = 0.195 + (1 - bolt) * 0.3; }); fan.scale.setScalar(Math.max(0.001, S(1.3, 1.5, p)));
    const spin = S(2.05, 2.25, p); rotor.rotation.z -= dt * 17 * spin;
    const blow = spin * (1 - S(2.45, 2.9, p) * 0.75); air.visible = blow > 0.01; air.material.opacity = 0.42 * blow;
    if (air.visible) { gust.forEach((g, j) => { const u = (g.o + clock * 0.42 * g.s) % 1; P.set(g.x, g.y, -L / 2 + 0.1 + u * (L + 1.1)); K.set(1, 1, Math.max(0.001, 0.55 * Math.sin(u * Math.PI) * g.s)); air.setMatrixAt(j, M.compose(P, Q, K)); }); air.instanceMatrix.needsUpdate = true; }
    const a = S(2.3, 2.8, p), c = S(2.4, 2.9, p); box.position.set(1.5, 0.125 + (1 - a) * 1.6, 1.1); chg.position.set(1.5, 0.185 + (1 - c) * 1.8, 0); [box, chg].forEach((o, j) => { const s = j ? c : a; o.visible = s > 0.002; o.scale.setScalar(Math.max(0.001, Math.min(1, s * 1.6))); });
step.visible = c > 0.5; step.scale.setScalar(Math.max(0.001, S(2.6, 2.8, p)));
    leads.forEach((l, j) => {
      const t = S(2.65 + j * 0.05, 3.1 + j * 0.05, p), pop = (g, k) => { g.visible = k > 0.01; g.scale.setScalar(Math.max(0.001, k)); };
      l.w.visible = t > 0.001; l.w.geometry.setDrawRange(0, Math.floor(l.w.userData.n * t / 6) * 6);
      pop(l.a, S(0, 0.08, t)); if (l.b) pop(l.b, S(0.9, 1, t));
    });
    tags.forEach((t) => t.place(p > 3.72 && !built));
    const live = S(3.1, 3.3, p); lamps.forEach((l, j) => { const on = live > 0.5 && (j > 1 ? j === 4 : Math.sin(clock * (9 + j * 4)) + Math.sin(clock * (23 - j * 5)) > -0.4); if (on) l.material.color.setHex(0x8fdc7a); else l.material.color.setScalar(0.2); });
  }
  // The cursor that shows it turns: takes hold, drags across, lets go, and the
  // next time drags it back, so the model never drifts. It stops for a real hand.
  const ghost = document.createElement('span'); ghost.className = 'ghost'; ghost.setAttribute('aria-hidden', 'true');
  ghost.innerHTML = '<i></i><svg viewBox="0 0 24 24"><path d="M5 2.5v17.2l4.6-4.3 2.9 6.6 3.1-1.4-2.9-6.4h6.3z"/></svg>'; stage.append(ghost);
  let gt = 0, way = 1, rest = 0.6, gone = 0;
  function guide(dt) {
    if (grip) rest = 2.5; else if (p > 3.72) rest -= dt;
    const on = p > 3.72 && rest <= 0; ghost.classList.toggle('on', on);
    if (!on) { gt = gone = 0; ghost.classList.remove('press'); return; }
    gt += dt;
    const w = canvas.clientWidth, h = canvas.clientHeight, small = camera.aspect < 1 && !built;
    const [a, b, y] = built ? [0.3, 0.7, 0.6] : small ? [0.26, 0.74, 0.74] : [0.58, 0.84, 0.6];
    const went = S(1, 2.7, gt), k = way > 0 ? went : 1 - went, idle = S(2.9, 3.8, gt) * (1 - S(4.4, 5.2, gt));
    turn -= (went - gone) * way * (b - a) * w * 0.006; gone = went;
    ghost.classList.toggle('press', gt > 0.8 && gt < 2.85);
    ghost.style.transform = `translate(${(a + (b - a) * k) * w}px, ${(y + 0.02 * Math.sin(went * Math.PI) + 0.09 * idle) * h}px)`;
    if (gt > 5.2) { gt = gone = 0; way = -way; }
  }
  function frame(now) {
    raf = 0; if (!seen || asleep() || rests()) return;
    raf = requestAnimationFrame(frame);
    if (!due(now, last)) return;
    const dt = Math.min(Math.max(0, now - last) / 1000, 0.05); last = now; pace(dt); guide(dt); pose(dt); r.render(scene, camera);
  }
  // Paused: only a hand or a key turns it.
  const rests = () => clock > 1 && !grip && Math.abs(vturn) < 0.02 && document.documentElement.classList.contains('still');
  function wake() { if (!raf && seen && !asleep()) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  stage.addEventListener('pointerdown', (e) => { if (p < 3.5 || e.button || e.target.closest('a')) return; grip = { x: e.clientX, y: e.clientY, t: e.timeStamp }; try { stage.setPointerCapture(e.pointerId); } catch (x) { /* gone */ } });
  stage.addEventListener('pointermove', (e) => { if (!grip) return; const dx = e.clientX - grip.x, dt = Math.max(8, e.timeStamp - grip.t) / 1000; turn -= dx * 0.006; if (e.pointerType === 'mouse') tip += (e.clientY - grip.y) * 0.004; tip = Math.min(0.75, Math.max(-0.3, tip)); vturn = -dx * 0.006 / dt * 0.6; grip = { x: e.clientX, y: e.clientY, t: e.timeStamp }; });
  if (built) {
    stage.tabIndex = 0; stage.setAttribute('role', 'group'); stage.setAttribute('aria-label', '3D model of the homelab. The left and right arrow keys turn it.');
    stage.addEventListener('keydown', (e) => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (!d) return; e.preventDefault(); rest = 2.5; vturn += d * 1.1; wake(); });
  }
  stage.addEventListener('pointerdown', wake); document.addEventListener('motion', () => { ghost.classList.remove('on', 'press'); wake(); });
  const let_ = () => { grip = null; }; stage.addEventListener('pointerup', let_); stage.addEventListener('pointercancel', let_);
  addEventListener('scroll', measure, { passive: true });
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; measure(); wake(); }).observe(section);
  document.addEventListener('visibilitychange', wake); document.addEventListener('motion', wake);
  new ResizeObserver(() => { if (canvas.clientWidth) { fit(); clear(); measure(); } }).observe(canvas);
  fit(); clear(); measure(); p = target; pose(0.016); r.render(scene, camera); section.classList.add('is-3d');
  // "Drag to turn" has said its piece five seconds after it is first seen.
  const hint = stage.querySelector('.hint');
  if (hint) new IntersectionObserver((es, io) => { if (!es.some((e) => e.isIntersecting)) return; io.disconnect(); setTimeout(() => hint.classList.add('said-it'), 5000); }, { threshold: 0.5 }).observe(hint);
  if (built) r.shadowMap.autoUpdate = false; // only the view turns, so one shadow does
}
