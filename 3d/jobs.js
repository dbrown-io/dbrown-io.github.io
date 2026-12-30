// One object for each job, built from code. Each comes out about two units
// across, centred on nothing in particular, ready to be turned about.
import { T, mesh, slab, cyl, tube } from './studio.js';
const V = (x, y) => new T.Vector2(x, y);

export const jobs = {
  // A tennis ball sitting in the curl of a dog's lead. userData.ball bounces on
  // its own; the lead lies where it is.
  dog(m) {
    const g = new T.Group(), all = new T.Group(), ball = new T.Group(), lead = new T.Group(), p = []; g.add(all); all.add(ball, lead);
    ball.add(mesh(new T.SphereGeometry(0.92, 112, 72), m.felt));
    // The seam of a tennis ball.
    for (let i = 0; i < 80; i++) { const t = i / 80 * Math.PI * 2, a = 0.7, b = 0.225; p.push([a * Math.cos(t) + b * Math.cos(3 * t), a * Math.sin(t) - b * Math.sin(3 * t), 2 * Math.sqrt(a * b) * Math.sin(2 * t)]); }
    ball.add(mesh(tube(p, 0.032, 200, true), m.black));
    ball.scale.setScalar(0.76);
    // Seen from above: a loop for the hand on the left, then once round the ball.
    const lie = (pts) => pts.map(([x, z, y = 0]) => [x, -0.62 + y, z]), R = 0.075;
    lead.add(mesh(tube(lie([[-0.94, 0.3], [-1.12, 0.52, 0.03], [-1.5, 0.66, 0.1], [-1.8, 0.4, 0.13], [-1.7, 0.02, 0.1], [-1.3, -0.02, 0.05], [-0.94, 0.2, 0.02]]), R, 120), m.grey));
    lead.add(mesh(tube(lie([[-0.98, 0.24], [-0.86, -0.3], [-0.45, -0.8], [0.2, -0.95], [0.82, -0.62], [1.04, 0.02], [0.84, 0.66], [0.34, 1.0], [-0.12, 1.06]]), R, 180), m.grey));
    const bar = (x, z, turn, w) => { const c = mesh(cyl(R * 1.45, R * 1.45, w, 32), m.metal, x, -0.62, z); c.rotation.set(Math.PI / 2, 0, turn); lead.add(c); };
    bar(-0.95, 0.2, -0.3, 0.2); bar(-0.1, 1.06, Math.PI / 2, 0.18);
    // The clip that goes on the collar: a swivel, a hook and its sprung gate.
    const clip = new T.Group(); clip.position.set(-0.24, -0.62, 1.06); clip.rotation.y = -0.16; lead.add(clip);
    clip.add(mesh(new T.SphereGeometry(0.1, 24, 16), m.metal));
    clip.add(mesh(tube([[-0.04, 0, 0], [-0.14, 0, 0.1], [-0.3, 0, 0.19], [-0.5, 0, 0.17], [-0.62, 0, 0.02], [-0.55, 0, -0.13], [-0.42, 0, -0.17]], 0.05, 70), m.metal));
    clip.add(mesh(tube([[-0.04, 0, -0.02], [-0.14, 0, -0.12], [-0.28, 0, -0.165], [-0.44, 0, -0.15]], 0.032, 30), m.metal));
    all.position.set(0.2, 0.08, -0.05); all.scale.setScalar(0.88);
    Object.assign(g.userData, { ball, lead });
    return g;
  },
  photography(m) {
    const g = new T.Group();
    g.add(mesh(slab(1.9, 1.14, 0.56, 0.2, 0.05), m.matt));
    g.add(mesh(slab(1.92, 0.26, 0.58, 0.06, 0.04), m.metal, 0, 0.53));
    g.add(mesh(slab(0.62, 0.34, 0.5, 0.1, 0.05), m.metal, 0, 0.7));
    [[0.56, 0.3, 0.3, 'black'], [0.5, 0.26, 0.52, 'metal'], [0.47, 0.3, 0.72, 'black']].forEach(([r, h, z, k]) => { const c = mesh(cyl(r, r, h), m[k], 0, -0.06, z); c.rotation.x = Math.PI / 2; g.add(c); });
    const eye = mesh(new T.SphereGeometry(0.5, 40, 20, 0, Math.PI * 2, 0, 0.75), m.glass, 0, -0.06, 0.5); eye.rotation.x = Math.PI / 2; g.add(eye);
    g.add(mesh(cyl(0.11, 0.11, 0.12), m.white, -0.66, 0.7));
    g.add(mesh(cyl(0.17, 0.17, 0.1), m.black, 0.64, 0.69));
    return g;
  },
  pc(m) {
    const g = new T.Group();
    g.add(mesh(slab(2.5, 0.72, 0.08, 0.04, 0.012), m.black));
    for (let i = 0; i < 8; i++) for (const s of [1, -1]) g.add(mesh(slab(0.22, 0.38, 0.06, 0.02, 0.01), m.grey, -1.02 + i * 0.29 + (i > 3 ? 0.02 : 0), 0.06, s * 0.06));
    const pins = new T.InstancedMesh(new T.BoxGeometry(0.026, 0.11, 0.092), m.metal, 52), M = new T.Matrix4();
    for (let i = 0; i < 52; i++) pins.setMatrixAt(i, M.makeTranslation(-1.17 + i * 0.0455 + (i > 27 ? 0.03 : 0), -0.29, 0));
    g.add(pins);
    return g;
  },
  // A desktop printer whose bed slides front to back. userData.run(u) prints a
  // small vase, u going from 0 to 1; it starts out finished.
  printing(m) {
    const g = new T.Group(), all = new T.Group(); g.add(all);
    const add = (to, ...a) => { const o = mesh(...a); to.add(o); return o; };
    const lie = (o) => { o.rotation.x = Math.PI / 2; return o; };
    // Foot: a low body front to back, and a wider one across, under the posts.
    lie(add(all, slab(1.0, 1.5, 0.2, 0.12, 0.04), m.white, 0, -0.98, 0.05));
    lie(add(all, slab(1.86, 0.56, 0.24, 0.12, 0.05), m.white, 0, -0.96, -0.16));
    for (const x of [-0.62, 0.62]) for (const z of [-0.33, 0.02]) add(all, cyl(0.07, 0.07, 0.06, 20), m.matt, x, -1.1, z);
    for (const x of [-0.28, 0.28]) add(all, new T.BoxGeometry(0.05, 0.05, 1.42), m.metal, x, -0.86, 0.05);
    // The little screen on the front right corner, tipped back to be read, and
    // far enough out that the bed slides past it.
    lie(add(all, slab(0.3, 0.34, 0.12, 0.06, 0.03), m.white, 0.93, -1.0, 0.16));
    const screen = new T.Group(); screen.position.set(0.93, -0.84, 0.25); screen.rotation.x = -0.62; all.add(screen);
    add(screen, slab(0.4, 0.32, 0.07, 0.05, 0.02), m.matt); add(screen, slab(0.34, 0.25, 0.02, 0.03, 0.005), m.glass, 0, 0, 0.04);
    for (let k = 0; k < 3; k++) add(screen, slab(0.2 - k * 0.05, 0.022, 0.006, 0.01, 0.002), m.white, -0.04 - k * 0.025, 0.06 - k * 0.06, 0.054);
    // Two posts and the bar across the top.
    for (const x of [-0.82, 0.82]) { add(all, slab(0.17, 1.72, 0.22, 0.05, 0.02), m.white, x, -0.02, -0.18); add(all, slab(0.05, 1.6, 0.02, 0.02, 0.004), m.metal, x, 0, -0.055); }
    add(all, slab(1.84, 0.17, 0.25, 0.07, 0.03), m.white, 0, 0.87, -0.18);
    // The reel of plastic on top.
    const reel = new T.Group(); reel.position.set(-0.36, 1.34, -0.18); all.add(reel);
    for (const z of [-0.11, 0.11]) { add(reel, new T.TorusGeometry(0.31, 0.035, 14, 64), m.matt, 0, 0, z); for (let k = 0; k < 3; k++) { const s = add(reel, new T.BoxGeometry(0.56, 0.06, 0.02), m.matt, 0, 0, z); s.rotation.z = k * Math.PI / 3; } }
    lie(add(reel, cyl(0.25, 0.25, 0.18, 56), m.plastic)); lie(add(reel, cyl(0.075, 0.075, 0.3, 28), m.metal));
    add(all, slab(0.1, 0.52, 0.05, 0.03, 0.01), m.white, -0.36, 1.13, -0.345);
    // The arm that climbs, and the head that runs along it.
    const arm = new T.Group(), head = new T.Group(); all.add(arm); arm.add(head);
    add(arm, slab(1.6, 0.15, 0.13, 0.03, 0.015), m.matt, 0, 0, -0.03); add(arm, slab(1.44, 0.035, 0.02, 0.01, 0.004), m.metal, 0, 0.02, 0.045);
    for (const x of [-0.82, 0.82]) add(arm, slab(0.24, 0.26, 0.2, 0.05, 0.02), m.matt, x, 0, 0);
    add(head, slab(0.36, 0.46, 0.26, 0.08, 0.035), m.white, 0, 0.03, 0.17); add(head, slab(0.25, 0.25, 0.03, 0.05, 0.01), m.black, 0, 0.07, 0.3);
    add(head, new T.TorusGeometry(0.075, 0.012, 10, 36), m.metal, 0, 0.07, 0.318);
    add(head, slab(0.2, 0.1, 0.16, 0.03, 0.01), m.matt, 0, -0.23, 0.17); add(head, cyl(0.05, 0.014, 0.09, 20), m.metal, 0, -0.31, 0.17);
    // The bed, its steel sheet and what is on it.
    const bed = new T.Group(); bed.position.y = -0.79; all.add(bed);
    lie(add(bed, slab(1.3, 1.24, 0.05, 0.06, 0.015), m.matt)); lie(add(bed, slab(1.24, 1.2, 0.02, 0.05, 0.005), m.grey, 0, 0.036)); lie(add(bed, slab(0.3, 0.1, 0.018, 0.03, 0.004), m.grey, 0, 0.036, 0.63));
    // One unbroken thread, wound upwards the way a printer really makes a vase.
    // Showing more of it is all that printing is, so nothing ever jumps.
    const TURNS = 36, TALL = 0.72, SEG = TURNS * 52, h = TALL / TURNS, tip = new T.Vector3();
    const wind = (u) => { const r = 0.2 + 0.13 * Math.sin(u * 4.4 + 0.35), a = u * TURNS * Math.PI * 2; return tip.set(Math.cos(a) * r, 0.052 + h / 2 + u * TALL, Math.sin(a) * r); };
    const made = new T.Group(); bed.add(made);
    const thread = add(made, new T.TubeGeometry(Object.assign(new T.CatmullRomCurve3([]), { getPoint: (u) => wind(u).clone(), getPointAt: (u) => wind(u).clone(), getUtoTmapping: (u) => u }), SEG, h * 0.8, 8), m.plastic); thread.raycast = () => {}; thread.frustumCulled = false;
    const base = add(made, new T.CircleGeometry(0.24, 40), m.plastic, 0, 0.055); base.rotation.x = -Math.PI / 2;
    // The feed tube, from the reel to the head, redrawn as the head moves.
    const feed = add(all, new T.BufferGeometry(), m.white); feed.frustumCulled = false; feed.raycast = () => {};
    // u: how much is printed. park: 0 with the nozzle on the thread, 1 with the
    // head moved out of the way. off: the finished vase being taken away.
    let fed = [9, 9];
    g.userData.run = (u, park = u < 1 ? 0 : 1, off = 0) => {
      thread.geometry.setDrawRange(0, Math.floor(u * SEG) * 48);
      wind(u);
      base.scale.setScalar(Math.max(0.001, Math.min(1, u * TURNS)));
      const mix = (a, b) => a + (b - a) * park;
      head.position.x = mix(tip.x, 0.46); bed.position.z = mix(0.17 - tip.z, 0.27); arm.position.y = mix(tip.y - 0.42, 0.33);
      made.scale.setScalar(Math.max(0.001, 1 - off)); made.position.y = off * 0.5; made.visible = off < 0.99;
      const x = head.position.x, y = arm.position.y + 0.27;
      if (Math.hypot(x - fed[0], y - fed[1]) > 0.005) { fed = [x, y]; feed.geometry.dispose(); feed.geometry = tube([[x, y, 0.15], [x * 0.9, y + 0.3, 0.13], [x * 0.4 - 0.1, 1.3, 0.18], [-0.36, 1.63, 0.0], [-0.42, 1.6, -0.16]], 0.018, 40); }
      reel.rotation.z = -u * 5;
    };
    g.userData.run(1);
    all.scale.setScalar(0.81); all.position.set(-0.05, -0.17, 0);
    return g;
  },
  // The set-up a video is filmed with, seen from where the speaker stands: a
  // phone on a tripod, a laptop on its own stand just under it with the script,
  // and a big soft light. userData.head is the phone, which follows; scroll moves
  // the script; glow is the light.
  filming(m) {
    const g = new T.Group(), all = new T.Group(), head = new T.Group(), LOW = -1.24; g.add(all); head.rotation.order = 'YXZ';
    const rod = (a, b, r, mat) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), o = mesh(cyl(r, r, A.distanceTo(B), 20), mat); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); all.add(o); return o; };
    const legs = (x, z, top, out, r, mat, turn) => { for (let i = 0; i < 3; i++) { const a = turn + i * Math.PI * 2 / 3, e = [x + Math.sin(a) * out, LOW, z + Math.cos(a) * out]; rod([x, top, z], e, r, mat); all.add(mesh(new T.SphereGeometry(r * 1.7, 16, 12), m.black, ...e)); } };
    // Tripod and phone, held on its side.
    const X = 0.42, Z = -0.62;
    legs(X, Z, -0.12, 0.56, 0.032, m.matt, Math.PI); rod([X, -0.2, Z], [X, 0.52, Z], 0.036, m.metal);
    all.add(mesh(cyl(0.085, 0.085, 0.12, 32), m.black, X, -0.1, Z));
    head.position.set(X, 0.56, Z); all.add(head); head.add(mesh(new T.SphereGeometry(0.075, 28, 18), m.metal));
    head.add(mesh(slab(0.16, 0.76, 0.05, 0.03, 0.015), m.matt, 0, 0.36, -0.05)); for (const y of [0.06, 0.68]) head.add(mesh(slab(0.2, 0.06, 0.17, 0.025, 0.012), m.matt, 0, y, 0.02));
    head.add(mesh(slab(1.16, 0.56, 0.075, 0.1, 0.025), m.white, 0, 0.37, 0.03));
    head.add(mesh(slab(0.32, 0.34, 0.04, 0.08, 0.015), m.white, -0.36, 0.44, 0.08));
    for (const [x, y] of [[-0.43, 0.515], [-0.43, 0.365], [-0.29, 0.44]]) { const a = mesh(cyl(0.062, 0.062, 0.05, 36), m.metal, x, y, 0.11), b = mesh(cyl(0.05, 0.05, 0.054, 36), m.glass, x, y, 0.111); a.rotation.x = b.rotation.x = Math.PI / 2; head.add(a, b); }
    const light = mesh(new T.SphereGeometry(0.028, 20, 14), m.plastic, -0.265, 0.55, 0.1); head.add(light);
    // Laptop, open, on a stand of its own.
    const lap = new T.Group(); lap.position.set(X, -0.5, 0.2); all.add(lap);
    lap.add(mesh(slab(1.22, 0.8, 0.05, 0.07, 0.018), m.metal)); lap.children[0].rotation.x = -Math.PI / 2;
    const keys = mesh(slab(1.02, 0.36, 0.012, 0.03, 0.004), m.black, 0, 0.028, -0.1); keys.rotation.x = -Math.PI / 2; const pad = mesh(slab(0.4, 0.2, 0.01, 0.02, 0.003), m.grey, 0, 0.027, 0.24); pad.rotation.x = -Math.PI / 2; lap.add(keys, pad);
    const lid = new T.Group(); lid.position.set(0, 0.03, -0.39); lid.rotation.x = -0.2; lap.add(lid);
    lid.add(mesh(slab(1.22, 0.8, 0.035, 0.07, 0.014), m.metal, 0, 0.4, -0.01)); lid.add(mesh(slab(1.18, 0.76, 0.01, 0.055, 0.003), m.black, 0, 0.4, 0.012));
    // The script: its title, then lines that are only marks at this size.
    const c = document.createElement('canvas'); c.width = 660; c.height = 1200; const x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, 660, 1200);
    x.fillStyle = '#fff'; x.font = '600 56px -apple-system, Inter, Arial, sans-serif'; x.fillText('Is anything', 60, 92); x.fillText('truly private?', 60, 158);
    [500, 440, 520, 300, 0, 480, 530, 400, 510, 220, 0, 520, 470, 350, 0, 500, 430, 520, 260].forEach((w, i) => { if (!w) return; x.globalAlpha = 0.8; x.fillRect(60, 218 + i * 50, w, 20); });
    const page = new T.CanvasTexture(c); page.colorSpace = T.SRGBColorSpace; page.repeat.set(1, 0.345); page.offset.set(0, 0.655); page.anisotropy = 8;
    lid.add(mesh(new T.PlaneGeometry(1.1, 0.69), new T.MeshBasicMaterial({ map: page, toneMapped: false }), 0, 0.4, 0.02));
    // The mark that shows which line is being read.
    lid.add(mesh(slab(0.035, 0.15, 0.012, 0.012, 0.003), m.plastic, -0.5, 0.42, 0.026));
    rod([X, -0.53, 0.14], [X, LOW + 0.03, 0.14], 0.036, m.metal); all.add(mesh(slab(0.5, 0.4, 0.04, 0.05, 0.012), m.matt, X, -0.545, 0.16)); all.children.at(-1).rotation.x = -Math.PI / 2;
    all.add(mesh(cyl(0.3, 0.32, 0.045, 64), m.matt, X, LOW + 0.01, 0.14));
    // The light: a white front, a black box behind it, a stand.
    const box = new T.Group(); box.position.set(-0.98, 0.52, -0.34); box.rotation.set(0.1, 0.5, 0, 'YXZ'); all.add(box);
    const glow = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    box.add(mesh(slab(1.0, 1.24, 0.1, 0.05, 0.02), m.black, 0, 0, -0.03)); box.add(mesh(slab(0.92, 1.16, 0.02, 0.03, 0.006), glow, 0, 0, 0.03));
    const back = mesh(new T.CylinderGeometry(0.7, 0.16, 0.42, 4, 1), m.matt, 0, 0, -0.28); back.geometry.rotateY(Math.PI / 4); back.rotation.x = Math.PI / 2; back.scale.set(1, 1, 1.22); box.add(back);
    const lamp = mesh(cyl(0.13, 0.13, 0.34, 40), m.black, 0, 0, -0.6); lamp.rotation.x = Math.PI / 2; box.add(lamp);
    const sx = -0.98 - 0.26, sz = -0.34 - 0.48; rod([sx, 0.5, sz], [sx, LOW + 0.2, sz], 0.034, m.metal); legs(sx, sz, -0.72, 0.42, 0.026, m.matt, 0.4);
    all.position.set(0.16, 0.06, 0.1); all.scale.setScalar(0.97);
    Object.assign(g.userData, { head, light, page, glow, yaw: 0, nod: 0 });
    return g;
  },
  garden(m) {
    const g = new T.Group();
    g.add(mesh(new T.LatheGeometry([V(0, -1), V(0.44, -1), V(0.47, -0.97), V(0.6, -0.32), V(0.7, -0.32), V(0.71, -0.1), V(0.62, -0.1), V(0.58, -0.2), V(0, -0.2)], 112), m.white));
    g.add(mesh(new T.SphereGeometry(0.58, 32, 10, 0, Math.PI * 2, 0, 0.7), m.matt, 0, -0.62));
    const plant = new T.Group(); plant.position.y = -0.25; g.add(plant); g.userData.plant = plant; g.userData.leaves = [];
    plant.add(mesh(tube([[0, -0.05, 0], [0.03, 0.3, 0], [-0.02, 0.67, 0]], 0.045), m.grey));
    [[1, 0.42, 0.95], [-1, 0.3, 0.78]].forEach(([s, y, k]) => {
      const n = 14, geo = new T.PlaneGeometry(1, 1, n, 8), a = geo.attributes.position;
      for (let i = 0; i < a.count; i++) { const u = a.getX(i) + 0.5, v = a.getY(i) * 2, w = 0.36 * Math.pow(Math.abs(Math.sin(Math.PI * u)), 0.7); a.setXYZ(i, u * 0.98, 0.62 * u - 0.5 * u * u + 0.12 * v * v, v * w); }
      geo.computeVertexNormals();
      const leaf = mesh(geo, m.leaf || (m.leaf = Object.assign(m.white.clone(), { side: T.DoubleSide })), 0, y + 0.25); leaf.scale.set(s * k, k, k); leaf.rotation.y = s * 0.25; leaf.userData.s = [s * k, k, k]; plant.add(leaf); g.userData.leaves.push(leaf);
    });
    return g;
  },
  tutoring(m) {
    const g = new T.Group();
    g.add(mesh(new T.LatheGeometry([V(0.56, -0.48), V(0.62, -0.48), V(0.6, 0.06), V(0.3, 0.2), V(0, 0.22)], 96), Object.assign(m.matt.clone(), { side: T.DoubleSide })));
    const top = mesh(slab(1.85, 1.85, 0.08, 0.05, 0.02), m.black, 0, 0.22); top.rotation.x = Math.PI / 2; g.add(top);
    g.add(mesh(cyl(0.08, 0.1, 0.07), m.white, 0, 0.29));
    g.add(mesh(tube([[0, 0.3, 0], [0.45, 0.31, 0.42], [0.86, 0.27, 0.8], [0.93, 0.1, 0.87], [0.93, -0.35, 0.87]], 0.026), m.white));
    g.add(mesh(cyl(0.055, 0.1, 0.36), m.white, 0.93, -0.5, 0.87));
    return g;
  },
  wash(m) {
    const g = new T.Group(), s = new T.Shape();
    s.moveTo(-1.15, -0.28); s.lineTo(1.12, -0.28); s.quadraticCurveTo(1.24, -0.27, 1.23, -0.08); s.quadraticCurveTo(1.21, 0.1, 0.72, 0.15);
    s.quadraticCurveTo(0.5, 0.52, 0.12, 0.55); s.lineTo(-0.42, 0.55); s.quadraticCurveTo(-0.8, 0.5, -0.98, 0.17); s.quadraticCurveTo(-1.24, 0.13, -1.23, -0.12); s.quadraticCurveTo(-1.23, -0.27, -1.15, -0.28);
    const body = new T.ExtrudeGeometry(s, { depth: 0.72, bevelEnabled: true, bevelSize: 0.09, bevelThickness: 0.13, bevelSegments: 6, curveSegments: 16 }); body.translate(0, 0, -0.36);
    g.add(mesh(body, m.white));
    const w = new T.Shape(); w.moveTo(-0.78, 0.17); w.lineTo(0.56, 0.17); w.quadraticCurveTo(0.4, 0.43, 0.1, 0.46); w.lineTo(-0.38, 0.46); w.quadraticCurveTo(-0.66, 0.42, -0.78, 0.17);
    const win = new T.ExtrudeGeometry(w, { depth: 1.0, bevelEnabled: false, curveSegments: 12 }); win.translate(0, 0, -0.5); g.add(mesh(win, m.glass));
    g.add(mesh(new T.BoxGeometry(0.07, 0.32, 1.02), m.white, -0.12, 0.32));
    for (const x of [-0.7, 0.72]) for (const z of [-0.42, 0.42]) { const t = mesh(cyl(0.27, 0.27, 0.2, 36), m.matt, x, -0.32, z), h = mesh(cyl(0.15, 0.15, 0.22, 28), m.metal, x, -0.32, z); t.rotation.x = h.rotation.x = Math.PI / 2; const wheel = new T.Group(); wheel.position.set(x, -0.32, 0); t.position.x = h.position.x = 0; t.position.y = h.position.y = 0; for (let i = 0; i < 5; i++) { const a = i * 1.2566, n = mesh(cyl(0.022, 0.022, 0.24, 12), m.black, Math.cos(a) * 0.09, Math.sin(a) * 0.09, z); n.rotation.x = Math.PI / 2; wheel.add(n); } wheel.add(t, h); g.add(wheel); (g.userData.wheels = g.userData.wheels || []).push(wheel); }
    for (const z of [-0.3, 0.3]) { const l = mesh(new T.SphereGeometry(0.09, 20, 12), m.metal, 1.25, 0.0, z); g.add(l); }
    return g;
  }
};

// The true colour of each one, a little muted. bloom() hands back a function
// that takes it from black and white (0) to colour (1).
const TRUE = {
  dog: { felt: 0xb9c63f, grey: 0xa8622f }, photography: { matt: 0x6e3f27 }, pc: { black: 0x1c5a40, metal: 0xc9a14a },
  printing: { plastic: 0xd2752f }, garden: { white: 0xb0603f, leaf: 0x5f8f45, grey: 0x5f8f45, matt: 0x3a2719 },
  filming: { plastic: 0xe0261c }, tutoring: { white: 0xd0a03c }, wash: { white: 0xb5282f }
};
export function bloom(k, m) {
  const all = Object.entries(TRUE[k]).map(([n, c]) => ({ mat: m[n], from: m[n].color.clone(), to: new T.Color(c) }));
  if (k === 'dog') all.push({ mat: m.felt, sheen: true, from: m.felt.sheenColor.clone(), to: new T.Color(0xd9e27a) });
  return (w) => all.forEach((o) => (o.sheen ? o.mat.sheenColor : o.mat.color).copy(o.from).lerp(o.to, w));
}
