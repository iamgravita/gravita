// The satellites: flat bodies, folded solar wings, every fitting modelled, lit by the same sun as the space station.
import * as THREE from 'three';
const { PI } = Math, V3 = THREE.Vector3;
let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const paint = (w, h, f, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; if (o.srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
// crumpled foil and brushed metal, as surface directions
function relief(n, height) {
  const h = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = height(x / n, y / n);
  const c = document.createElement('canvas'); c.width = c.height = n; const x2 = c.getContext('2d'), im = x2.createImageData(n, n), at = (x, y) => h[((y + n) % n) * n + (x + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = at(x - 1, y) - at(x + 1, y), b = at(x, y + 1) - at(x, y - 1), l = Math.hypot(a, b, 1), i = (y * n + x) * 4; im.data[i] = (a / l * .5 + .5) * 255; im.data[i + 1] = (b / l * .5 + .5) * 255; im.data[i + 2] = (1 / l * .5 + .5) * 255; im.data[i + 3] = 255; }
  x2.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
export function skins(env, small) {
  const q = small ? .5 : 1, M = o => new THREE.MeshStandardMaterial({ ...env, ...o });
  // solar cells: black-blue silicon behind glass, cut corners, fine silver fingers and brighter tabs
  const N = [6, 14], W = 1024 * q, H = 1024 * q;
  const cells = rough => (x, w, h) => { const a = w / N[0], b = h / N[1]; x.fillStyle = rough ? '#808080' : '#8d8f96'; x.fillRect(0, 0, w, h); s = 77;
    for (let i = 0; i < N[0]; i++) for (let j = 0; j < N[1]; j++) { const g = rnd(), u = a * .018, v = b * .03, k = b * .12, X = i * a + u, Y = j * b + v, A = a - 2 * u, B = b - 2 * v; x.beginPath(); x.moveTo(X + k, Y); x.lineTo(X + A - k, Y); x.lineTo(X + A, Y + k); x.lineTo(X + A, Y + B - k); x.lineTo(X + A - k, Y + B); x.lineTo(X + k, Y + B); x.lineTo(X, Y + B - k); x.lineTo(X, Y + k); x.closePath();
      if (rough) { const r = 34 + g * 22 | 0; x.fillStyle = `rgb(0,${r},0)`; x.fill(); continue; } const d = x.createLinearGradient(X, Y, X + A, Y + B); d.addColorStop(0, `rgb(${14 + g * 7 | 0},${21 + g * 9 | 0},${50 + g * 20 | 0})`); d.addColorStop(1, `rgb(${9 + g * 5 | 0},${13 + g * 6 | 0},${35 + g * 14 | 0})`); x.fillStyle = d; x.fill();
      x.strokeStyle = 'rgba(150,160,190,.20)'; x.lineWidth = Math.max(.6, q); x.beginPath(); for (let n = 1; n < 26; n++) { const p = X + A * n / 26; x.moveTo(p, Y + 2); x.lineTo(p, Y + B - 2); } x.stroke(); x.fillStyle = 'rgba(190,194,205,.75)'; for (const m of [.27, .73]) x.fillRect(X, Y + B * m - q, A, 2.2 * q); } };
  const facets = Array.from({ length: 150 }, () => [rnd(), rnd(), (rnd() - .5) * 2, (rnd() - .5) * 2, rnd()]);
  const foil = relief(small ? 128 : 256, (x, y) => { let b = 9, f = 0; for (const [a, c, u, v, k] of facets) { let dx = x - a, dy = y - c; dx -= Math.round(dx); dy -= Math.round(dy); const d = dx * dx + dy * dy; if (d < b) { b = d; f = (dx * u + dy * v) * 60 + k * 1.2; } } return f; });
  const plate = paint(512 * q, 512 * q, (x, w, h) => { x.fillStyle = '#b9bcc2'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '60,64,72'},${rnd() * .05})`; x.fillRect(0, rnd() * h, w, 1); } const n = 4, a = w / n; x.strokeStyle = 'rgba(38,40,46,.75)'; x.lineWidth = 1.6 * q; for (let i = 0; i <= n; i++) { x.strokeRect(i * a, -5, 0, h + 10); x.strokeRect(-5, i * a, w + 10, 0); } x.fillStyle = 'rgba(40,42,48,.85)'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < 6; k++) for (const [u, v] of [[k / 5, 0], [k / 5, 1], [0, k / 5], [1, k / 5]]) { x.beginPath(); x.arc(i * a + a * (.07 + .86 * u), j * a + a * (.07 + .86 * v), 1.7 * q, 0, 7); x.fill(); } }, { srgb: true });
  const tile = paint(512 * q, 512 * q, (x, w, h) => { x.fillStyle = '#d9dad8'; x.fillRect(0, 0, w, h); const n = 20, a = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.beginPath(); x.arc((i + .5 + (j % 2 ? .25 : -.25)) * a, (j + .5) * a, a * .33, 0, 7); x.fillStyle = 'rgba(120,122,126,.30)'; x.fill(); x.strokeStyle = 'rgba(90,92,96,.55)'; x.lineWidth = q; x.stroke(); } x.strokeStyle = '#4a4c52'; x.lineWidth = 9 * q; x.strokeRect(0, 0, w, h); }, { srgb: true });
  const back = paint(256, 512, (x, w, h) => { x.fillStyle = '#1b1a1c'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(190,130,60,.55)'; x.lineWidth = 3; for (const p of [.18, .22, .78, .82]) { x.beginPath(); x.moveTo(w * p, 0); x.lineTo(w * p, h); x.stroke(); } x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 1; for (let i = 0; i < 40; i++) { x.beginPath(); x.moveTo(0, i * h / 40); x.lineTo(w, i * h / 40); x.stroke(); } }, { srgb: true });
  const cr = paint(W, H, cells(true)); s = 7;
  return {
    cells: M({ map: paint(W, H, cells(false), { srgb: true }), roughnessMap: cr, roughness: 1, metalness: .12 }), back: M({ map: back, roughness: .55, metalness: .1 }),
    plate: M({ map: plate, roughness: .40, metalness: .30 }), metal: M({ color: '#a9adb4', roughness: .30, metalness: .92 }), dark: M({ side: THREE.DoubleSide, color: '#1d1e22', roughness: .48, metalness: .35 }),
    gold: M({ color: '#e0a64c', roughness: .36, metalness: .80, normalMap: foil, normalScale: new THREE.Vector2(.95, .95) }), silver: M({ color: '#cfd3da', roughness: .34, metalness: .72, normalMap: foil, normalScale: new THREE.Vector2(.8, .8) }),
    tile: M({ map: tile, roughness: .46, metalness: 0 }), white: M({ color: '#dededa', roughness: .42, metalness: 0, side: THREE.DoubleSide }), glass: M({ color: '#07090d', roughness: .04, metalness: .1 }), wire: M({ color: '#3a2413', roughness: .6, metalness: 0 }),
  };
}
// one craft as a handful of meshes, one per material
export function craft(K, full) {
  const bag = {}, E = new THREE.Euler(), M = new THREE.Matrix4();
  const add = (k, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, uv = 0, frame) => { const g = geo.index ? geo.toNonIndexed() : geo, b = bag[k] ||= { P: [], N: [], U: [] }; g.applyMatrix4(M.makeRotationFromEuler(E.set(rx, ry, rz)).setPosition(x, y, z)); if (frame) g.applyMatrix4(frame); const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { b.P.push(p.getX(i), p.getY(i), p.getZ(i)); b.N.push(n.getX(i), n.getY(i), n.getZ(i)); if (uv) { const a = Math.abs(n.getX(i)), c = Math.abs(n.getY(i)), d = Math.abs(n.getZ(i)); b.U.push(...(c >= a && c >= d ? [p.getX(i) * uv, p.getZ(i) * uv] : a >= d ? [p.getZ(i) * uv, p.getY(i) * uv] : [p.getX(i) * uv, p.getY(i) * uv])); } else b.U.push(t.getX(i), t.getY(i)); } };
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), rod = (r, l, n = 14, r2 = r, open = false) => new THREE.CylinderGeometry(r2, r, l, n, 1, open), ball = (r, n = 20) => new THREE.SphereGeometry(r, n, n * .7 | 0);
  const tube = (r, ...p) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new V3(...q))), 36, r, 7);
  // body: a honeycomb deck, its rim, foil underneath
  add('plate', box(2.5, .13, 3.5), 0, 0, 0, 0, 0, 0, .55); add('gold', box(2.40, .10, 3.40), 0, -.10, 0, 0, 0, 0, .9);
  if (full) {
    for (const f of [-1, 1]) { add('metal', box(.045, .19, 3.56), f * 1.26, 0, 0); add('metal', box(2.56, .19, .045), 0, 0, f * 1.76); for (let i = 0; i < 9; i++) add('metal', rod(.022, .03, 8), f * 1.26, .11, -1.6 + i * .4); }
    // equipment: wrapped boxes, a finned radiator, the tank, wheels, harness
    add('gold', box(.86, .34, .74), -.62, .23, .42, 0, .02, 0, 1.3); add('silver', box(.62, .26, .92), .66, .19, .66, 0, -.02, 0, 1.3); add('dark', box(.52, .20, .52), .10, .165, 1.28); add('white', box(.70, .035, .98), .70, .085, -.62);
    for (let i = 0; i < 15; i++) add('metal', box(.66, .075, .012), .70, .14, -1.06 + i * .063);
    add('silver', ball(.30, 28), -.62, .22, -.62, 0, 0, 0, 1.6); add('metal', new THREE.TorusGeometry(.305, .016, 8, 40), -.62, .22, -.62, PI / 2); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .78; add('metal', rod(.018, .34, 8), -.62 + Math.cos(a) * .33, .13, -.62 + Math.sin(a) * .33, .28 * Math.sin(a), 0, -.28 * Math.cos(a)); }
    for (let i = 0; i < 4; i++) { const x = .02 + (i % 2) * .24, z = .16 + (i >> 1) * .24; add('dark', rod(.095, .11, 24), x, .12, z); add('metal', rod(.04, .13, 16), x, .125, z); }
    add('wire', tube(.018, [-.2, .10, .5], [.0, .13, .62], [.02, .12, 1.0], [.1, .16, 1.1])); add('wire', tube(.014, [-.2, .10, .56], [-.04, .14, .7], [-.02, .12, 1.05], [.04, .16, 1.14])); add('dark', tube(.016, [.35, .10, .3], [.36, .13, -.1], [.2, .10, -.5], [-.3, .16, -.66])); add('wire', tube(.015, [-1.05, .09, .1], [-1.1, .11, -.5], [-1.08, .09, -1.1], [-.8, .12, -1.4]));
    // laser links: a turning yoke with a dark lens
    for (const [x, z, a, b] of [[-1.0, 1.42, .5, .55], [1.02, 1.46, -.7, .4], [-.98, -1.46, 2.4, .5]]) { const F = new THREE.Matrix4().makeRotationY(a).setPosition(x, .065, z); add('metal', rod(.125, .07, 28), 0, .035, 0, 0, 0, 0, 0, F); for (const f of [-1, 1]) add('white', box(.03, .24, .12), f * .125, .18, 0, 0, 0, 0, 0, F); add('white', rod(.095, .26, 28), 0, .23, .02, PI / 2 - b, 0, 0, 0, F); const d = new THREE.Vector3(0, Math.sin(b), Math.cos(b)); add('metal', new THREE.TorusGeometry(.09, .012, 8, 32), 0, .23 + d.y * .135, .02 + d.z * .135, -b, 0, 0, 0, F); add('glass', ball(.082, 24), 0, .23 + d.y * .10, .02 + d.z * .10, 0, 0, 0, 0, F); }
    // star trackers under black shades, dishes, an antenna mast
    for (const f of [-1, 1]) { add('white', box(.15, .13, .15), f * .24 + .1, .13, -1.36, 0, f * .5, 0); add('dark', rod(.055, .22, 24, .105, true), f * .24 + .1, .30, -1.40, -.30, 0, -f * .26); add('glass', rod(.05, .01, 20), f * .24 + .1, .21, -1.375, -.30, 0, -f * .26); }
    const dish = new THREE.LatheGeometry(Array.from({ length: 14 }, (_, i) => { const r = i / 13 * .36; return new THREE.Vector2(r, r * r * .85); }), 44);
    for (const [x, z, a] of [[-1.42, .95, .62], [1.42, -1.05, -.62]]) { const F = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.28, 0, a)).setPosition(x, .22, z); add('white', dish.clone(), 0, 0, 0, 0, 0, 0, 0, F); add('metal', new THREE.TorusGeometry(.36, .008, 6, 48), 0, .11, 0, PI / 2, 0, 0, 0, F); add('metal', rod(.03, .16, 12), 0, -.08, 0, 0, 0, 0, 0, F); add('dark', rod(.035, .07, 14), 0, .33, 0, 0, 0, 0, 0, F); for (let i = 0; i < 3; i++) { const q = i * 2.094; add('metal', rod(.006, .36, 6), Math.cos(q) * .15, .21, Math.sin(q) * .15, -Math.sin(q) * .87, 0, Math.cos(q) * .87, 0, F); } }
    for (const [x, z] of [[.35, -1.62], [-.3, 1.55]]) { add('white', box(.17, .03, .17), x, .09, z); add('metal', box(.11, .012, .11), x, .11, z); }
    // engine, its ring glowing no more than metal does
    add('dark', rod(.17, .16, 32), 0, -.01, 1.85, PI / 2); add('metal', rod(.13, .22, 32, .20, true), 0, -.01, 1.90, PI / 2); add('white', new THREE.TorusGeometry(.115, .03, 12, 36), 0, -.01, 1.96);
    // phased arrays on the side that faces the ground
    for (const a of [-.60, .60]) for (const b of [-1.08, 0, 1.08]) add('tile', box(1.1, .05, 1.0), a, -.175, b);
  } else add('silver', box(1.1, .22, 1.6), 0, .16, .2, 0, 0, 0, 1);
  // each wing is a folded blind of narrow panels on a boom, never perfectly flat
  const n = full ? 12 : 4, len = 6.6, q = len / n;
  for (const f of [-1, 1]) {
    add('metal', rod(full ? .05 : .07, .74), f * 1.60, .10, 0, 0, 0, PI / 2); if (full) { add('dark', rod(.11, .16, 24), f * 1.34, .10, 0, 0, 0, PI / 2); for (const z of [-1, 1]) add('metal', rod(.022, 1.52, 8), f * 1.80, .10, z * .66, PI / 2, 0, f * z * -.18); }
    for (let i = 0; i < n; i++) { const t = f * (i % 2 ? 1 : -1) * (full ? .060 : .03), x = f * (1.98 + q * (i + .5)), wide = q * 1.006, F = new THREE.Matrix4().makeRotationZ(t).setPosition(x, .10, 0), up = new THREE.PlaneGeometry(wide, 2.78); add('cells', up, 0, .013, 0, -PI / 2, 0, 0, 0, F); add('back', new THREE.PlaneGeometry(wide, 2.78), 0, -.013, 0, PI / 2, 0, 0, 0, F);
      if (full) { for (const z of [-1, 1]) add('metal', box(wide, .030, .022), 0, 0, z * 1.40, 0, 0, 0, 0, F); const hx = f * (1.98 + q * i), hy = .10 + (i % 2 ? 1 : -1) * Math.sin(.06) * q / 2 * (i ? 1 : 0); for (const z of [-1.18, -.4, .4, 1.18]) add('metal', rod(.019, .16, 10), hx, hy, z, PI / 2); } else add('metal', box(wide, .02, 2.8), 0, 0, 0, 0, 0, 0, 0, F); }
    if (full) { add('metal', box(.05, .06, 2.86), f * 1.97, .10, 0); add('metal', box(.045, .05, 2.84), f * (1.99 + len), .10, 0); add('wire', tube(.012, [f * 1.25, .10, .2], [f * 1.5, .02, .26], [f * 1.8, .06, .3], [f * 1.98, .09, .34])); for (const z of [-1.1, 1.1]) add('metal', rod(.006, len, 5), f * (1.98 + len / 2), .155, z, 0, 0, PI / 2); }
  }
  const g = new THREE.Group(); for (const k in bag) { const b = bag[k], o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(b.U, 2)); const m = new THREE.Mesh(o, K[k]); m.frustumCulled = false; m.castShadow = m.receiveShadow = full; g.add(m); } return g;
}
