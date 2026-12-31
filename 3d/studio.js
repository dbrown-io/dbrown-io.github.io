// The photo studio every 3D scene shares: one renderer set-up, one set of soft
// lights to reflect, black, white and metal to build with, and a few shapes.
import * as T from './three.js';

// Everything 3D shares one frame rate. It starts at 30 a second, which leaves room
// for the page to finish loading, and goes up to 60 once the screen keeps time:
// within 3 seconds on a computer, 10 on a phone. A device that cannot hold 60 goes
// back to an even 30, gets one more try 15 seconds later, and then stays there.
const phone = matchMedia('(pointer: coarse)').matches, [soonest, latest, spell] = phone ? [2500, 10000, 1000] : [800, 3000, 400];
export const beat = { fps: 30 };
let before = 0, ran = 0, part = 0, ticks = 0, late = 0, bad = 0, falls = 0, wait = 0;
function listen(now) {
  const gap = now - before; if (!gap) return; before = now;
  if (gap < 0 || gap > 250) { part = ticks = late = 0; return; } // it was asleep
  ran += gap; part += gap; ticks++; if (gap > 25) late++;
  if (part < spell) return;
  const share = late / ticks; part = ticks = late = 0;
  if (beat.fps === 30) { if (ran >= wait && (ran >= soonest && share <= 0.1 || ran >= latest - spell && share <= 0.35)) { beat.fps = 60; bad = 0; } return; }
  bad = share > 0.35 ? bad + 1 : 0;
  if (bad * spell >= 2000) { beat.fps = 30; wait = ++falls > 1 ? Infinity : ran + 15000; }
}
// Is it time to draw? Asked at every refresh of the screen, whatever its speed.
export function due(now, last) { listen(now); return now - last >= 1000 / beat.fps - 4; }

// Out of sight, or still in view with another window being used (site.js).
export const asleep = () => document.hidden || document.documentElement.classList.contains('away');

export function studio(canvas, opts) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.debug.checkShaderErrors = false; // asking makes the browser stop and wait
  r.toneMapping = T.ACESFilmicToneMapping;
  r.toneMappingExposure = opts.exposure || 1;
  const scene = new T.Scene();
  scene.environment = softboxes(r, opts.fill || 0.04);
  const camera = new T.PerspectiveCamera(opts.fov || 30, 1, 0.1, 100);
  // Drawn larger than it is shown and shrunk, which keeps the edges smooth on an
  // ordinary screen, up to a limit: a whole window of it is a lot to fill.
  const own = window.devicePixelRatio || 1;
  const cap = opts.pixels || 9e6;
  let most = Math.min(Math.max(own, opts.pixels ? 1.5 : 2), opts.pixels ? 2 : 2.5), slow = 0;
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    r.setPixelRatio(Math.max(1, Math.min(most, Math.sqrt(cap / Math.max(1, w * h)))));
    r.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  // Under a second of slow frames and the picture is drawn a little coarser.
  function pace(dt) {
    slow = dt > 1.45 / beat.fps ? slow + dt : Math.max(0, slow - dt * 2);
    if (slow > 0.7 && most > 1) { most = Math.max(1, r.getPixelRatio() * 0.75); slow = 0; fit(); }
  }
  return { r, scene, camera, fit, pace };
}

// A dark room with white panels in it. Only its reflection is ever seen.
function softboxes(r, fill) {
  const room = new T.Scene();
  const wall = new T.Mesh(new T.SphereGeometry(20, 24, 12), new T.MeshBasicMaterial({ color: new T.Color(fill, fill, fill), side: T.BackSide }));
  room.add(wall);
  [[0, 11, 2, 9, 5, 7], [-11, 3, 3, 3, 9, 8], [11, 1, -2, 1.6, 10, 11], [2, -3, 12, 7, 1.2, 1.1], [0, 4, -12, 12, 2, 5]].forEach(([x, y, z, w, h, v]) => {
    const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v, v), side: T.DoubleSide }));
    p.position.set(x, y, z);
    p.lookAt(0, 0, 0);
    room.add(p);
  });
  const pm = new T.PMREMGenerator(r);
  const env = pm.fromScene(room, 0.03).texture;
  pm.dispose();
  return env;
}

const phys = (color, roughness, extra) => new T.MeshPhysicalMaterial(Object.assign({ color, roughness }, extra));
export const mats = () => ({
  white: phys(0xe9e9e9, 0.42, { clearcoat: 0.5, clearcoatRoughness: 0.25 }),
  black: phys(0x0c0c0c, 0.32, { clearcoat: 1, clearcoatRoughness: 0.12 }),
  matt: phys(0x161616, 0.75),
  felt: phys(0xc9c9c9, 1, { sheen: 1, sheenRoughness: 0.6, sheenColor: new T.Color(1, 1, 1) }),
  grey: phys(0x6f6f6f, 0.55),
  metal: phys(0xb5b5b5, 0.28, { metalness: 1 }),
  glass: phys(0x050505, 0.04, { clearcoat: 1, clearcoatRoughness: 0.02 }),
  plastic: phys(0xf0f0f0, 0.6)
});

export const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };

function roundRect(w, h, r) {
  const s = new T.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}
// A slab with rounded corners (r) and a softened edge (b), depth along z.
export function slab(w, h, d, r, b = 0.02) {
  const g = new T.ExtrudeGeometry(roundRect(w - 2 * b, h - 2 * b, Math.max(0.001, r - b)), { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 10 });
  g.translate(0, 0, -d / 2 + b);
  return g;
}
export const cyl = (r1, r2, h, n = 80) => new T.CylinderGeometry(r1, r2, h, n);
export const tube = (pts, r, n = 60, closed = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), closed), n, r, 16, closed);
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export { T };
