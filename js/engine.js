import * as THREE from 'three';
import * as G from './shaders.js';
import { SKIES, PASSING } from './skies.js';
import { place, sunAt } from './earth.js';
import { liveClouds, hereNow } from './weather.js';
import { Station, glow } from './station.js';
import { skins, craft } from './craft.js';
import { PULSE, SCORE, STYLE } from './score.js';
const { gsap, ScrollTrigger } = window;
const V3 = THREE.Vector3, C = h => new THREE.Color(h);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// how wide the view opens during the fall, against distance: wide enough to keep the ring of light in sight, then the dark closes over it
const LENS = [[0, 1.45], [.30, 1.62], [.62, 2.22], [1.10, 2.34], [1.79, 1.90], [2.48, 1.34], [3.05, 1.04], [3.2958, 1], [9, 1]];
const lens = d => { const x = Math.log(d); let i = 0; while (i < LENS.length - 2 && x > LENS[i + 1][0]) i++; const [a, p] = LENS[i], [b, q] = LENS[i + 1]; const m = k => k <= 0 || k >= LENS.length - 1 ? 0 : (LENS[k + 1][1] - LENS[k - 1][1]) / (LENS[k + 1][0] - LENS[k - 1][0]), h = b - a, t = clamp((x - a) / h), t2 = t * t, t3 = t2 * t; return p * (2 * t3 - 3 * t2 + 1) + h * m(i) * (t3 - 2 * t2 + t) + q * (3 * t2 - 2 * t3) + h * m(i + 1) * (t3 - t2); };
const WHITE = C('#ffffff');
const LEG = 1600;                       // distance between songs
const LONG = { earth: 4.6 };            // some worlds lie farther out: how many times the usual distance and scroll
const GLASS = .70;                      // the covers let a little of the scene behind them through
const FARTHER = 3;                      // and how much longer the scroll there is
const BASE = ['#080505', '#e0b48c', '#fff1e4'];   // colours outside any song's world
// the station's way past: [moment, across, up (as slopes), log of the distance]
const PASS = [[0, .30, .16, 6.05], [.16, .17, .06, 4.5], [.40, .13, -.10, 3.22], [.62, .10, -.15, 2.84], [.80, .04, -.06, 2.58], [.91, .0, .34, 2.30], [1, -.02, 1.7, 2.05]];
const PASS_T = [[0, .10, .16, 6.2], [.16, .06, .08, 4.9], [.40, .02, .00, 3.70], [.62, -.01, -.04, 3.36], [.80, -.03, .06, 3.05], [.91, -.04, .50, 2.7], [1, -.04, 2.0, 2.4]];
const along = (K, k, x) => { let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++; const m = j => j <= 0 || j >= K.length - 1 ? 0 : (K[j + 1][k] - K[j - 1][k]) / (K[j + 1][0] - K[j - 1][0]), a = K[i], b = K[i + 1], h = b[0] - a[0], t = clamp((x - a[0]) / h), t2 = t * t, t3 = t2 * t; return a[k] * (2 * t3 - 3 * t2 + 1) + h * m(i) * (t3 - 2 * t2 + t) + b[k] * (3 * t2 - 2 * t3) + h * m(i + 1) * (t3 - t2); };
const LEN = { dive: 165, travel: 150, dwell: 95, leave: 105, end: 100, rest: 40, jump: 74 };  // scroll length, in % of screen height

export class Engine {
  constructor(canvas, data, sound, view) {
    this.view = view;
    this.canvas = canvas; this.songs = data.songs; this.sound = sound; this.n = data.songs.length;
    this.mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
    this.phone = this.mobile && Math.min(innerWidth, innerHeight) < 600;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    this.r.autoClear = false; this.r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.S = { z: 0, d: 27, inc: .105, intro: 1, fin: 0, shift: 1, away: 0, hyper: 0, open: 1, iss: 0, home: 0 }; this.calmE = 0; this.way = 1;
    this.flow = 0; this.rise = 0; this.burst = 0; this.feat = { hold: true, score: true, pulse: true, light: true, poster: true, ...data.features };
    this.I = { fade: 0, stars: 0, disc: 0 };       // opening reveal, played once by time
    this.pt = { x: 0, y: 0, tx: 0, ty: 0 }; this.v = 0; this.t = 0; this.active = -1; this.on = {};
    this.pr = Math.min(devicePixelRatio || 1, this.mobile ? 2.25 : 2); this.sharp = Math.min(devicePixelRatio || 1, 3);  // on phones the covers keep the full screen resolution whatever the scene behind them uses
    this.hq = this.pr < 1.5 ? 1.4 : 1; this.floor = Math.min(devicePixelRatio || 1, this.mobile ? 1.25 : 1); this.near = this.songs.map(() => 0);
    this.scene = new THREE.Scene(); this.front = new THREE.Scene(); this.uPt = { value: new THREE.Vector2() }; this.cam = new THREE.PerspectiveCamera(50, 1, .1, 9000);
    this.ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.clock = () => Date.now(); this.zs = [0]; for (const q of [...this.songs, {}]) this.zs.push(this.zs.at(-1) - LEG * (q.world ? LONG[q.world] || 1 : .2)); this.spin = { value: 0 }; this.beat = { value: 0 }; this.tick = { value: 0 }; this.mus = { value: 1 }; this.hand = { value: new THREE.Vector4() }; this.mine = { value: new THREE.Vector4(0, 0, 1, 0) }; this.song = { e: .6, ten: 0, kick: 0, since: 99, w: 0, st: STYLE.origin }; this.g = { x: .5, y: .5, m: 0, on: false, vel: 0 }; this.rings = Array.from({ length: 6 }, () => ({ x: .5, y: .5, t: 99, k: 0, a: 0 })); this.waves = { value: this.rings.map(() => new THREE.Vector4()) }; this.scr = { value: new V3(1, 1, 1) };
    let s = 11; this.rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  }
  mat(vs, fs, u = {}, o = {}) {
    const U = { uT: this.tick, uN: { value: this.noise }, uNM: { value: this.noiseMip }, uBeat: this.beat, uMus: this.mus, uHand: this.hand, uMine: this.mine, uO: { value: 1 }, uRot: { value: 0 } };
    for (const k in u) U[k] = u[k] && u[k].value !== undefined ? u[k] : { value: u[k] };
    return new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: U, ...o });
  }
  add(vs, fs, u, o) { return this.mat(vs, fs, u, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, ...o }); }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.quad, this.ortho); }

  async load(progress) {
    const total = this.n + 3; let done = 0; const step = () => progress(++done / total);
    const opt = { depthBuffer: false, type: THREE.UnsignedByteType };
    const nrt = new THREE.WebGLRenderTarget(1024, 1024, { ...opt, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    this.pass(new THREE.ShaderMaterial({ vertexShader: G.QUAD_VS, fragmentShader: G.BAKE_NOISE }), nrt); this.noise = nrt.texture;
    const nm = new THREE.WebGLRenderTarget(1024, 1024, { ...opt, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
    this.pass(new THREE.ShaderMaterial({ vertexShader: G.QUAD_VS, fragmentShader: G.BAKE_NOISE }), nm); this.noiseMip = nm.texture;  // smooth version for surfaces seen at a distance
    step(); await new Promise(r => setTimeout(r));
    const tl = new THREE.TextureLoader();
    this.covers = this.songs.map(() => ({ value: null }));
    await Promise.all(this.songs.map((s, i) => new Promise(ok => { const at = this.songs.findIndex(q => q.cover === s.cover); if (at < i) { this.covers[i] = this.covers[at]; step(); return ok(); } const got = t => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; this.covers[i].value = t; this.r.initTexture(t); step(); ok();
    }, no = () => { step(); ok(); }, big = () => tl.load(s.cover, got, undefined, no);
      this.phone ? tl.load(s.cover.replace(/\.jpg$/, '-m.webp'), got, undefined, big) : big(); })));
    // the opening only waits for the first region; the others arrive while it plays
    const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
    const blk = blank; this.earthMaps = { day: { value: blk }, dayR: { value: blk }, night: { value: blk }, nightR: { value: blk }, cl: { value: blk }, has: { value: 0 }, lon: { value: 0 } };
    this.shot = {}; for (const k in SKIES) this.shot[k] = { value: blank, on: 0 };
    const first = [this.songs[0].world, 'field'], small = this.mobile && !this.still || innerWidth * devicePixelRatio < 1300;
    const fetchSky = k => k === 'earth' ? this.loadEarth() : new Promise(ok => { const q = SKIES[k], one = k === 'field'; tl.load(`sky/${q.file || k}${small && !one ? '-m' : ''}.webp`, async t => { await this.calmly(t.image);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = this.mobile ? 4 : 8; this.r.initTexture(t); const u = this.shot[k]; u.value = t; u.born = this.t; ok();
    }, undefined, () => ok()); });
    const used = new Set([...this.songs.map(q => q.world), ...PASSING.map(q => q[0])].filter(k => SKIES[k]));
    if (this.still) await Promise.all([...used, 'field'].map(fetchSky)); else await Promise.all(first.filter(k => SKIES[k]).map(fetchSky));
    this.later = async () => { for (const k of used) if (!first.includes(k)) await fetchSky(k); };
    this.build(); step(); this.resize();
    for (const q of [this.scene, this.front]) q.traverse(o => { o.visible = true; });
    if (!this.still) { await this.r.compileAsync(this.scene, this.cam); await this.r.compileAsync(this.front, this.cam); this.tune(); } step();
  }

  build() {
    const { scene } = this;
    this.pal = [BASE, ...this.songs.map(s => s.colors), BASE].map(p => p.map(C));
    this.cur = BASE.map(C);
    const raw = o => { o.frustumCulled = false; scene.add(o); return o; };
    // distant stars, real galaxies, flying stars
    this.holeRT = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, type: THREE.HalfFloatType });
    this.holeBlit = raw(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat(G.QUAD_VS, G.HOLE_BLIT, { uM: this.holeRT.texture }, { transparent: true, depthWrite: false, depthTest: false }))); this.holeBlit.renderOrder = -19;
    this.holeMat = this.mat(G.QUAD_VS, G.HOLE_FS(this.mobile ? 92 : 150), { uRes: new THREE.Vector2(), uShift: new THREE.Vector2(), uPt: new THREE.Vector2(), uD: 27, uInc: .1, uRoll: -.30, uStars: 1, uDisc: 1, uFov: .5, uFall: 0 });
    const roll = new V3(0, 0, 1), R = this.rnd, nf = this.mobile ? 5200 : 11000, fp = new Float32Array(nf * 3), fs = new Float32Array(nf * 4);
    for (let i = 0; i < nf; i++) { let z = R() * 2 - 1; const a = R() * 6.2832; if (i % 5 < 3) z = (R() + R() + R() - 1.5) * .34;  // three in five lie along the galactic band
      const q = Math.sqrt(1 - z * z), v = new V3(q * Math.cos(a), z, q * Math.sin(a)).applyAxisAngle(roll, .5); fp.set([v.x, v.y, v.z], i * 3); fs.set([Math.pow(R(), 7), R(), R(), R()], i * 4); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('aS', new THREE.BufferAttribute(fs, 4));
    this.far = raw(new THREE.Points(fg, this.add(G.FAR_VS, G.FAR_FS, { uPR: 1 }))); this.far.renderOrder = -18;
    const nw = this.mobile ? 2000 : 5200, L = 900, ao = new Float32Array(nw * 3), ar = new Float32Array(nw * 3);
    for (let i = 0; i < nw; i++) { const a = R() * 6.2832, q = 9 + Math.pow(R(), .62) * 420; ao.set([Math.cos(a) * q, Math.sin(a) * q, R() * L], i * 3); ar.set([R(), R(), R()], i * 3); }
    const wg = new THREE.InstancedBufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); wg.setIndex([0, 1, 2, 0, 2, 3]);
    wg.setAttribute('aO', new THREE.InstancedBufferAttribute(ao, 3)); wg.setAttribute('aR', new THREE.InstancedBufferAttribute(ar, 3));
    this.warp = raw(new THREE.Mesh(wg, this.add(G.WARP_VS, G.WARP_FS, { uZ: 0, uStretch: 0, uThin: 0, uRise: 0, uL: L, uRes: new THREE.Vector2(), uCam: this.cam.position, uTint: this.cur[1] }, { side: THREE.DoubleSide }))); this.warp.renderOrder = 3;  // behind the artwork

    // galaxies from the Webb Deep Field, scattered over the whole sky
    const ng = this.mobile ? 420 : 640, gp = new Float32Array(ng * 3), gc = new Float32Array(ng * 3), gk = new Float32Array(ng * 3), ST = [0, 4, 5, 13, 2, 15];
    for (let i = 0; i < ng; i++) { const z = R() * 2 - 1, a = R() * 6.2832, q = Math.sqrt(1 - z * z), star = i % 14 === 0; gp.set([q * Math.cos(a), z, q * Math.sin(a)], i * 3);
      if (star) { const c = ST[Math.floor(R() * ST.length)], big = R(); gc.set([.5 + (c % 4) * .125, 1 - (Math.floor(c / 4) + 1) * .25, .125], i * 3); gk.set([.06 + big * big * .11, 0, .75], i * 3); }
      else { const c = Math.floor(R() * 48), big = Math.pow(R(), 4); gc.set([(c % 8) * .0625, 1 - (Math.floor(c / 8) + 1) * .125, .0625], i * 3); gk.set([.020 + big * .085, R() * 6.28, .45 + R() * .5], i * 3); } }
    const fgx = new THREE.InstancedBufferGeometry(); const pl = new THREE.PlaneGeometry(1, 1); fgx.setAttribute('position', pl.attributes.position); fgx.setIndex(pl.index);
    fgx.setAttribute('aP', new THREE.InstancedBufferAttribute(gp, 3)); fgx.setAttribute('aC', new THREE.InstancedBufferAttribute(gc, 3)); fgx.setAttribute('aK', new THREE.InstancedBufferAttribute(gk, 3));
    this.field = raw(new THREE.Mesh(fgx, this.add(G.FIELD_VS, G.FIELD_FS, { uMap: this.shot.field, uAsp: 1 }))); this.field.renderOrder = -17;
    // things along the way; each entry knows its place and how to fade
    this.items = []; this.worlds = []; this.uH = { value: 900 }; this.uRes = this.warp.material.uniforms.uRes; this.uText = { value: new THREE.Vector4(.5, .5, 1, 1) };
    const put = (o, x, y, z, far = 3400, op = 1) => { o.position.set(x, y, z); scene.add(o); const it = { o, z, far, op, m: [] }; o.traverse(q => q.material && it.m.push(q.material)); it.solid = it.m.some(q => !q.transparent); this.items.push(it); return it; };
    for (let i = 0; i < this.n; i++) {  // nothing is passed after the last song: only stars, then the black hole
      const [k, sd, x, y, size, along, turn] = PASSING[i % PASSING.length], m = this.photo(k, null), side = i % 2 ? 1 : -1; m.scale.setScalar(size); m.rotation.set(k === 'cliffs' ? -.55 : 0, sd * side * -.35, turn);
      const it = put(m, x * sd * side, y, this.zs[i] - LEG * along, 1500, .8); it.sky = this.shot[k]; it.back = 320; it.pass = i;
    }
    this.songs.forEach((s, i) => this.world(s, i, put));
    this.uniq = this.songs.map((s, i) => i).filter(i => this.songs.findIndex(q => q.cover === this.songs[i].cover) === i);  // the closing orbit shows each cover once
  }
  // phones: decode a picture off the main thread, then hand it over only while the page is still, never in the middle of a swipe
  async calmly(img) {
    if (!this.mobile || this.still || !this.st) return; try { await img.decode?.(); } catch {}
    const t0 = performance.now(); do await new Promise(r => setTimeout(r, 60)); while (performance.now() - t0 < 6000 && (this.held || this.trip || this.idle < .25 || Math.abs(this.v) > 40));
  }
  // the whole planet at low detail, and the half around the visitor at full detail
  async loadEarth() {
    const E = this.earthMaps, lon = place()[1], first = Math.round((lon + 180) / 45) - 2, img = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `sky/earth/${n}.webp`; });
    const tex = async (src, gray) => { await this.calmly(src); const t = new THREE.Texture(src); if (gray) t.format = THREE.RedFormat; else t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = this.mobile ? 8 : 16; t.needsUpdate = true; this.r.initTexture(t); return t; };
    try {
      E.lon.value = (first * 45 + 90 - 180) * Math.PI / 180;
      const [d, n] = await Promise.all(['day', 'night'].map(img)); E.day.value = await tex(d); E.night.value = await tex(n, true);
      for (const [k, to] of [['day', 'dayR'], ['night', 'nightR']]) { const s = await Promise.all([0, 1, 2, 3].map(i => img(k + ((first + i) % 8 + 8) % 8))), c = document.createElement('canvas'); c.width = 3840; c.height = s[0].naturalHeight; const x = c.getContext('2d'); for (let i = 0; i < 4; i++) { await this.calmly(s[i]); x.drawImage(s[i], i * 960, 0); } const t = await tex(c, k === 'night'); t.wrapS = THREE.ClampToEdgeWrapping; E[to].value = t; }
      E.has.value = 1; const own = await img(this.mobile ? 'clouds-m' : 'clouds'); E.cl.value = await tex(own, true); if (this.still) await this.loadStation(); else setTimeout(() => this.loadStation(), 1200); if (!this.still || window.__wx) this.weatherNow(own, tex);
    } catch (e) { console.warn('Earth images', e); }
  }
  // real clouds of this hour, and the weather in the visitor's nearest big city; asked again every half hour
  async weatherNow(own, tex) {
    const E = this.earthMaps, w = this.wx ||= {}; clearTimeout(this.wxT); this.wxT = setTimeout(() => document.hidden ? 0 : this.weatherNow(own, tex), 18e5);
    await Promise.allSettled([liveClouds(this.mobile ? 2048 : 3072, own).then(async c => { const t = await tex(c, true), old = E.cl.value; E.cl.value = t; if (w.live) old.dispose(); w.live = true; }), hereNow().then(h => { if (h) w.here = h; })]);
    this.on.weather?.(w); if (this.tall && w.here && !w.fit && !this.still) { w.fit = true; const go = () => this.held || this.trip || this.warping ? setTimeout(go, 400) : this.resize(); setTimeout(go, 80); }
  }
  // place, turn and light the globe: far away it is the whole planet, up close it is your region from orbit
  orbit(d, cam) {
    const E = this.earth, R = Math.PI / 180, far = ss(260, 1700, d), B = this.rise, T = this.tall;
    const y = (T ? -640 : -960) * (1 - far) - 40 * far - (T ? 620 : 230) * ss(0, 1500, B), zz = (T ? -1450 : -1340) - 250 * far + B; E.g.position.set(0, y, (B > 0 ? cam.position.z - 9 : E.z) + zz);
    const up = E.up = cam.position.clone().sub(E.g.position).normalize(), off = (T ? 15 : 19) * (1 - far) - (B > 0 ? (Math.atan2(T ? 1450 : 1340, T ? 640 : 960) - Math.atan2(up.z, up.y)) / R : 0), la = (E.at[0] - off) * R, lo = E.at[1] * R - far * 1.1;
    const U = new V3(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)), Ea = new V3(-Math.sin(lo), Math.cos(lo), 0), No = U.clone().cross(Ea), ex = new V3(1, 0, 0).addScaledVector(up, -up.x).normalize(), ny = up.clone().cross(ex); E.ex = ex; E.ny = ny;
    // world axes written in the Earth's own axes
    const col = k => U.clone().multiplyScalar(up[k]).addScaledVector(Ea, ex[k]).addScaledVector(No, ny[k]), X = col('x'), Y = col('y'), Z = col('z'); E.G.set(X.x, Y.x, Z.x, X.y, Y.y, Z.y, X.z, Y.z, Z.z);
    const [sa, so] = sunAt(this.clock()), s = new V3(Math.cos(sa) * Math.cos(so), Math.cos(sa) * Math.sin(so), Math.sin(sa)); E.L.set(X.dot(s), Y.dot(s), Z.dot(s)).normalize(); E.sun.position.copy(cam.position).addScaledVector(E.L, 6500); E.sun.scale.setScalar(2600 * Math.max(.001, 1 - ss(.02, .22, this.S.hyper)));
  }

  // a real photograph, given depth
  photo(k, near) {
    const q = SKIES[k], w = q.size[0], h = q.size[1], n = this.mobile ? 150 : 240;
    const g = new THREE.PlaneGeometry(w, h, n, Math.round(n * h / w)), core = q.core || 0, mid = { dancer: [.487, .481], phantom: [.476, .467], spiral: [.51, .49] }[k] || [.5, .5];
    const m = new THREE.Mesh(g, this.add(G.PHOTO_VS, G.PHOTO_FS, { uMap: this.shot[k], uDepth: q.depth, uCore: core, uMid: new THREE.Vector2(...mid), uLight: q.light, uLod: (this.mobile ? 6.2 : 6.8) + (q.soft || 0), uPt: this.uPt, uRes: this.uRes, uText: this.uText, uNear: near || { value: 0 } }, { side: THREE.DoubleSide }));
    m.frustumCulled = false; return m;
  }

  // satellites in low Earth orbit: a few close by, and a train of them following one another above the horizon
  leo(z, put) {
    // one sun for everything that is built rather than photographed, with real shadows, and the planet's own glow from below
    const sun = this.sun = new THREE.DirectionalLight('#fff', 0), c = sun.shadow.camera, n = this.mobile ? 1024 : 2048; sun.castShadow = true; sun.shadow.mapSize.set(n, n); sun.shadow.bias = -.0012; this.sky = new THREE.HemisphereLight('#222a3a', '#86a4d2', 0); this.scene.add(sun, sun.target, this.sky); Object.assign(this.r.shadowMap, { enabled: true, autoUpdate: false, type: THREE.PCFSoftShadowMap });
    this.reach = r => { if (c.right === r) return; Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 60 }); c.updateProjectionMatrix(); }; this.reach(9);
    this.env = { envMap: glow(this.r), envMapIntensity: 1 }; this.tip = new THREE.Euler();
    const g = new THREE.Group(), K = skins(this.env, this.mobile), A = craft(K, true), B = craft(K, false); this.lit = Object.values(K); this.tipped(this.lit); this.sats = [];
    //        depth  height on screen (wide, tall)  scale  start  speed  slope
    const one = (d, hw, ht, q, at, sp, sl, full, turn) => { const o = (full ? A : B).clone(); o.scale.setScalar(q); o.rotation.set(...turn); g.add(o); this.sats.push({ o, d, hw, ht, at, sp, sl }); };
    one(62, .285, .088, 1.12, .24, .0060, .035, true, [.72, .42, .10]); one(118, .200, .118, .92, .60, .0046, .035, true, [.66, .36, .08]); one(190, .150, .138, .95, .86, .0038, .035, true, [.62, .34, .08]);
    for (let k = 0; k < 11; k++) one(330, .098, .050, .62, .10 + k * .034, .0034, .030, false, [.60, .30, .06]);
    const it = put(g, 0, 0, z, 760); it.back = 420; it.solid = false;
  }
  tipped(l) { for (const m of l) m.envMapRotation = this.tip; }
  // the space station, once everything else is in
  async loadStation() {
    if (this.iss) return; const I = this.iss = new Station(); I.latest(); I.tick(this.clock());
    try { const m = await I.load(`sky/iss${this.mobile ? '-m' : ''}.glb`, this.r, this.env, q => this.calmly(q)); this.tipped(I.mats); this.scene.add(m); m.visible = true; if (this.still) this.r.compile(this.scene, this.cam); else await this.r.compileAsync(m, this.cam, this.scene); m.visible = false; I.ready = true; } catch (e) { console.warn('Space station', e); }
  }
  // where it hangs in front of you as you come in, from a point of light ahead to right over your head
  flyby(cam) {
    const I = this.iss, E = this.earth, u = this.S.iss, m = I?.model; this.issShow = 0; if (!m) return; const on = I.ready && this.guest && u > 0 && u < 1 && E.g.visible; m.visible = on; if (!on) return;
    const T = this.tall, K = T ? PASS_T : PASS, q = k => along(K, k, u), d = Math.exp(q(3)), p = I.at, f = new V3().addScaledVector(E.ex, Math.sin(p.az)).addScaledVector(E.ny, Math.cos(p.az)), r = new V3().crossVectors(E.up, f);
    m.position.set(q(1) * d, q(2) * d, this.S.z - d); m.matrixAutoUpdate = true; m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.clone().negate(), E.up, r)); I.face(-f.dot(E.L), E.up.dot(E.L), -r.dot(E.L)); this.issShow = ss(.20, .34, u) * ss(.83, .72, u);
  }
  // one light for the station and the satellites: the real sun, and moonlight once the Earth is in the way
  lamp() {
    const E = this.earth, L = this.sun; if (!L) return; const on = E.g.visible && (this.S.z - E.z < 760 || this.iss?.model?.visible); if (!on) return;
    const c = E.up.dot(E.L), day = ss(-.385, -.325, c), low = 1 - ss(-.33, .05, c), ground = ss(-.12, .40, c), l = new V3(.42, .80, .42).normalize().lerp(E.L, day).normalize(), m = this.iss?.model, near = m?.visible, at = near ? m.position : this.sats[0].o.position.clone().setZ(this.sats[0].o.position.z + E.z);
    if (near) L.target.position.copy(at); else this.sats[0].o.getWorldPosition(L.target.position); this.reach(near ? 6.6 : 9); L.position.copy(L.target.position).addScaledVector(l, 30); L.updateMatrixWorld(); L.target.updateMatrixWorld();
    L.color.setRGB(.52, .66, 1).lerp(new THREE.Color(1, 1 - .30 * low, 1 - .56 * low), day); L.intensity = 1.15 * (1 - day) + 4.3 * day; this.tip.set(Math.atan2(E.up.z, E.up.y), 0, 0);
    this.sky.position.copy(E.up); this.sky.intensity = .42 + 1.25 * ground; const e = .16 + 1.15 * ground; for (const q of this.lit) q.envMapIntensity = e; if (this.iss?.mats) for (const q of this.iss.mats) q.envMapIntensity = e; this.r.shadowMap.needsUpdate = true;
  }

  world(s, i, put) {
    const [A, B, D] = this.pal[i + 1], side = i % 2 ? 1 : -1, z = this.zs[i + 1], R = this.rnd; this.uH ||= { value: 900 };
    const W = { side, z, heroes: [] }, hero = (o, wide, tall, far, op) => { const it = put(o, wide[0] * side, wide[1], z + wide[2], far || 1960, op); W.heroes.push({ o, wide, tall, z }); return it; };
    const nearU = W.near = { value: 0 }, sky = SKIES[s.world] ? s.world : 'tarantula', q = SKIES[sky]; W.sky = q;
    if (sky === 'earth') {
      const g = new THREE.Group(), sp = new THREE.SphereGeometry(1, 256, 192), top = 1.024, L = new V3(0, 1, 0), G3 = new THREE.Matrix3(), at = place(), E = this.earthMaps;
      const globe = new THREE.Mesh(sp, this.mat(G.MESH_VS, G.EARTH_FS, { uL: L, uG: G3, uDay: E.day, uDayR: E.dayR, uNig: E.night, uNigR: E.nightR, uCl: E.cl, uHas: E.has, uLon: E.lon, uNear: nearU, uRes: this.uRes, uText: this.uText })); g.add(globe);
      const air = new THREE.Mesh(sp, this.add(G.MESH_VS, G.AIR_FS, { uL: L, uTop: Math.sqrt(1 - 1 / (top * top)) }, { side: THREE.BackSide })); air.scale.setScalar(top); g.add(air); g.scale.setScalar(1000);
      const it = put(g, 0, -980, z, 2900); it.back = 760; it.solid = false; it.keep = true;
      const sun = new THREE.Mesh(this.pl1 ||= new THREE.PlaneGeometry(1, 1), this.add(G.BILL_VS, G.SUN_FS, {})); sun.scale.setScalar(2600); sun.frustumCulled = false; put(sun, 0, 0, z, 2900).back = 760;
      this.earth = { g, sun, L, G: G3, at, home: at, z };
      this.leo(z, put);
    } else {
      const m = this.photo(sky, nearU), it = hero(m, q.wide, q.tall, 2150); it.sky = this.shot[sky]; it.back = 380; if (q.tilt) m.rotation.set(q.tilt[0], q.tilt[1] * side, 0);
    }
    // artwork
    const g = new THREE.Group(), plate = this.plate ||= new THREE.PlaneGeometry(1.02, 1.02, 56, 56), skin = back => new THREE.Mesh(plate, this.mat(G.ART_VS, G.ART_FS, { uBack: back, uMap: this.covers[i], uHas: this.covers[i].value ? 1 : 0, uB: B, uC: D, uPt: this.uPt, uMelt: 0, uSpan: 4, uC2: new V3(), uWave: this.waves, uScr: this.scr, uPulse: new THREE.Vector2(), uGlobe: new V3(...(s.id === 'starlink' ? [-0.0593, -1.0423, 0.9503] : [0, 0, 0])) }, { transparent: true, depthTest: false, depthWrite: false }));
    const slab = new THREE.Group(), art = skin(0), edge = skin(1); edge.position.z = -.02; edge.renderOrder = 0; art.renderOrder = 1; art.userData.song = i; edge.material.uniforms.uO = art.material.uniforms.uO; slab.add(edge, art); this.front.add(slab);
    g.position.z = z; this.scene.add(g);
    Object.assign(W, { g, slab, art }); this.worlds.push(W);
  }

  // ── The journey: one GSAP timeline, scrubbed by ScrollTrigger ────────────
  route(track) {
    const S = this.S, n = this.n, tl = this.tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    // the fall: distance shrinks by the same share with every step, so the hole grows steadily to the end;
    // the path lifts over the disc, crosses its inner edge and goes straight down
    const fall = x => 1 - (27 * Math.exp(-2.9957 * Math.pow(x, 1.55)) - 1.35) / 25.65;
    tl.to(S, { d: 1.35, duration: LEN.dive - 5, ease: fall }, 5).to(S, { shift: 0, duration: 78, ease: 'sine.inOut' }, 12).to(S, { inc: .30, duration: 88, ease: 'sine.inOut' }, 30).to(S, { inc: .16, duration: LEN.dive - 118, ease: 'sine.inOut' }, 118);
    // each leg starts and ends at the drift speed, with no jolt where a song begins
    const S7 = x => x * x * x * x * (35 - 84 * x + 70 * x * x - 20 * x * x * x), glide = x => .0042 * x + .9958 * S7(x);
    // the long way to Earth: up to light speed early, back down before the planet fills the sky, then a slow arrival
    const arrive = (() => { const N = 600, a = [0]; for (let i = 0; i < N; i++) { const x = (i + .5) / N, r = 1 - x; a.push(a[i] + .012 + ss(0, .17, x) * (1 - ss(.30, .52, x)) + .30 * ss(.2, .45, x) * r * r * (3 - 2 * r) * 1.6); } return x => { const q = clamp(x) * N, i = Math.min(N - 1, q | 0); return (a[i] + (a[i + 1] - a[i]) * (q - i)) / a[N]; }; })();
    let t = LEN.dive; this.stops = []; this.legs = []; tl.set(S, { open: 0 }, t - 40).to(S, { intro: 0, duration: 3 }, t - 2).to(S, { open: 1, duration: 80, ease: 'none' }, t);  // the sky is shut long before the dark lifts, so nothing ahead can show early
    for (let i = 0; i < n; i++) {
      const z = this.zs[i + 1], long = LEN.travel * (LONG[this.songs[i].world] ? FARTHER : 1); tl.to(S, { z: z + 13.2, duration: long, ease: this.songs[i].world === 'earth' ? arrive : glide }, t); this.legs.push([t, t + long]); t += long; if (this.songs[i].world === 'earth') tl.to(S, { iss: 1, duration: 176 }, t - 240).to(S, { home: 1, duration: 88, ease: 'sine.inOut' }, t - 116);  // the space station on the way in, then round to the visitor's own part of the world
      this.stops.push(t + LEN.dwell * .4); tl.to(S, { z: z + 9, duration: LEN.dwell }, t); t += LEN.dwell;
    }
    // leaving the last world: on past it, low over the surface as it slides away underneath ...
    const zl = this.zs[n] - 34, E = LEN.end; tl.to(S, { z: zl, duration: LEN.leave, ease: x => .16 * x + .84 * x * x }, t).to(S, { away: 1, duration: LEN.leave, ease: x => .35 * x + .65 * x * x * (3 - 2 * x) }, t); t += LEN.leave;
    // ... Earth is behind now, so back up to light speed ...
    tl.to(S, { hyper: .85, duration: LEN.jump * .62, ease: 'sine.inOut' }, t - LEN.jump * .22).to(S, { hyper: 0, duration: LEN.jump * .84, ease: 'sine.inOut' }, t + LEN.jump * .48); t += LEN.jump;
    const h = t - LEN.jump * .32;
    // ... and the black hole comes out of the dark ahead
    tl.set(S, { d: 120, inc: .16, shift: 1 }, h).to(S, { z: this.zs[n + 1], duration: E, ease: 'sine.out' }, t).to(S, { d: 21, duration: E * 1.1, ease: 'power3.out' }, h + E * .08).to(S, { fin: 1, duration: E * .5 }, h + E * .08);
    t += LEN.end; this.stops.push(t + 10); tl.to(S, { d: 18.5, duration: LEN.rest }, t); t += LEN.rest;
    this.total = t; track.style.height = `calc(${t} * var(--vh, 1vh) + 100 * var(--vh, 1vh))`;
    ScrollTrigger.config({ ignoreMobileResize: true });
    this.st = ScrollTrigger.create({ trigger: track, start: 'top top', end: 'bottom bottom', onUpdate: s => { if (this.guard()) return; if (s.progress !== this.goal) this.dir = Math.sign(s.progress - this.goal); this.goal = s.progress; this.idle = 0; } }); this.goal = 0; this.prog = 0; this.pv = 0; this.idle = 9;
  }
  // while the window is changing size the scroll position means nothing: keep the place we had
  guard() {
    if (this.refitting) return true; if (!this.fitted || !this.view) return false;
    const [w, h] = this.fitted.split(',').map(Number), V = this.view.large; return V.offsetWidth !== w || Math.abs(V.offsetHeight - h) > 140;
  }
  scrollOf(i) { return i < 0 ? 0 : this.stops[i] / this.total * (this.st.end - this.st.start); }
  travel(i, instant) {
    const y = this.scrollOf(i), from = scrollY; this.trip?.kill();
    if (instant || this.calm) { scrollTo(0, y); this.goal = this.prog = i < 0 ? 0 : this.stops[i] / this.total; this.pv = 0; this.lz = undefined; return; }
    const o = { y: from }; this.trip = gsap.to(o, { y, duration: clamp(1.6 + Math.abs(y - from) / innerHeight * .28, 1.8, 5.2), ease: 'sine.inOut', onUpdate: () => scrollTo(0, o.y), onComplete: () => { this.trip = null; } });
  }
  // instant warp: a blink, and you drop out of light speed at the destination
  warpTo(i) {
    this.trip?.kill(); this.trip = null; if (this.calm || this.warping) return this.travel(i, true);
    this.warping = true; const I = this.I; gsap.killTweensOf(I); Object.assign(I, { stars: 1, disc: 1 });
    gsap.to(I, { fade: 0, duration: .14, ease: 'power2.in', onComplete: () => {
      this.travel(i, true); this.tl.progress(this.prog); this.v = i < 0 ? 0 : 5200; this.idle = 9; ScrollTrigger.update(); this.warping = false; gsap.to(I, { fade: 1, duration: .32, ease: 'power2.out' }); } });
  }
  open(skip) {
    const I = this.I; if (skip || this.calm) { Object.assign(I, { fade: 1, stars: 1, disc: 1 }); return; }
    gsap.timeline().to(I, { fade: 1, duration: 1.2 }, .2).to(I, { stars: 1, duration: 4, ease: 'power1.inOut' }, .3).to(I, { disc: 1, duration: 4.6, ease: 'power2.inOut' }, 1.3);
  }

  resize() {
    const V = this.view, [w, h] = this.force || [V?.large.offsetWidth || innerWidth, V?.large.offsetHeight || innerHeight]; if (!w || !h) return; if (!this.force) { this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px'; }  // the picture is never stretched: it keeps its own size until it is redrawn
    this.w = w; this.h = h; const pr = this.pr, W = Math.round(w * pr), H = Math.round(h * pr);
    const cp = this.mobile ? Math.max(pr, this.sharp) : pr, CW = Math.round(w * cp), CH = Math.round(h * cp);
    this.r.setPixelRatio(1); if (this.canvas.width !== CW || this.canvas.height !== CH) this.r.setSize(CW, CH, false); this.cam.aspect = w / h; this.tall = w / h < 1; this.fov0 = this.tall ? 62 : w / h < 1.25 ? 56 : 50;
    this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: W * H > 5.5e6 || this.mobile ? 2 : 4 });
    const hs = this.hq; this.holeRT.setSize(Math.round(W * hs), Math.round(H * hs)); this.holeMat.uniforms.uRes.value.set(W * hs, H * hs);
    this.down?.forEach(t => t.dispose()); this.up?.forEach(t => t.dispose()); this.down = []; this.up = []; const N = this.mobile ? 5 : 6, o = { type: THREE.HalfFloatType, depthBuffer: false };
    for (let i = 1; i <= N; i++) { const a = Math.max(2, W >> i), b = Math.max(2, H >> i); this.down.push(new THREE.WebGLRenderTarget(a, b, o)); if (i < N) this.up.push(new THREE.WebGLRenderTarget(a, b, o)); }
    this.dm ||= new THREE.ShaderMaterial({ vertexShader: G.QUAD_VS, fragmentShader: G.DOWN_FS, uniforms: { uM: { value: null }, uPx: { value: new THREE.Vector2() }, uTh: { value: 0 } }, depthTest: false });
    this.um ||= new THREE.ShaderMaterial({ vertexShader: G.QUAD_VS, fragmentShader: G.UP_FS, uniforms: { uM: { value: null }, uPx: { value: new THREE.Vector2() }, uK: { value: 1 } }, depthTest: false, blending: THREE.AdditiveBlending, transparent: true });
    this.fm ||= new THREE.ShaderMaterial({ vertexShader: G.QUAD_VS, fragmentShader: G.FINAL_FS(this.mobile ? 8 : 14), depthTest: false, uniforms: { uM: { value: null }, uG: { value: null }, uVan: { value: new THREE.Vector2(.5, .5) }, uAsp: { value: 1 }, uWarp: { value: 0 }, uT: this.tick, uFade: { value: 1 }, uBloom: { value: .5 }, uSharp: { value: .45 }, uTint: { value: C('#ffffff') }, uMass: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uRing: this.waves, uTime: { value: new THREE.Vector4() }, uOpen: { value: new THREE.Vector2(9, 1) }, uNM: { value: this.noiseMip } } });
    this.fm.uniforms.uAsp.value = w / h; this.uH.value = H; this.field.material.uniforms.uAsp.value = w / h; this.uText.value.set(...(this.tall ? [.5, .16, .95, .40] : [.5, .5, .34, .42])); this.far.material.uniforms.uPR.value = Math.max(1, pr) * (h > 700 ? 1 : .85); this.warp.material.uniforms.uRes.value.set(W, H);
    // artwork: beside the text on wide screens, above it on tall ones
    const hh = Math.tan(this.fov0 * Math.PI / 360) * 11, hw = hh * w / h;
    this.lay = this.tall ? h < 720 ? { s: Math.min(hw * 1.36, hh * .76), x: 0, y: hh * .38 } : { s: Math.min(hw * 1.52, hh * .86), x: 0, y: hh * .36 } : { s: Math.min(hh * 1.24, hw * .80), x: hw * .43, y: hh * .02 };
    if (this.tall && !this.force) {  // the cover fills the space between the menu and the words, whatever the phone
      let text = 0; const small = V?.small.offsetHeight || h; for (const q of document.querySelectorAll('.panel h2')) text = Math.max(text, q.parentElement.offsetHeight - q.offsetTop);
      const top = 66, room = Math.max(90, small - (text || 250) - 22 - top), px = Math.min(w * (w < 600 ? .78 : .70), room, 640); this.lay = { s: px / h * 2 * hh, x: 0, y: hh * (1 - 2 * (top + room / 2) / h) }; }
    for (const W2 of this.worlds) for (const k of W2.heroes) { const p = this.tall ? k.tall : k.wide; k.o.position.set(p[0] * W2.side, p[1], k.z + p[2]); if (p[3]) { k.o.scale.setScalar(p[3]); k.o.rotation.z = p[4]; } }
  }

  // a finger on the glass, or a page still gliding: not the moment to change size
  busyHand() { return this.warping || this.mobile && this.st && (this.held || this.g.on || !!this.trip || this.idle < .25); }
  fits() { const V = this.view, k = [V.large.offsetWidth, V.large.offsetHeight, V.small.offsetHeight].join(); if (k === this.fitted) return true; this.fitted = k; this.refitting = true; return false; }
  refit() {
    if (!this.st) { this.fitted = ''; this.refitting = false; return; } const p = this.goal; this.phone = this.mobile && Math.min(this.view.large.offsetWidth, this.view.large.offsetHeight) < 600;
    this.resize(); ScrollTrigger.refresh(); scrollTo(0, p * (this.st.end - this.st.start)); ScrollTrigger.update(); this.goal = this.prog = p; this.pv = 0; this.idle = 9; if (!this.still) { this.tl.progress(p); this.lz = undefined; this.frame(0); }
    clearTimeout(this.settle); this.settle = setTimeout(() => { if (!this.trip && !this.held) scrollTo(0, p * (this.st.end - this.st.start)); ScrollTrigger.update(); this.refitting = false; }, 260);  // the browser's own scroll events for the change arrive a moment later
  }

  frame(dt) {
    const { S, I, cam } = this, U = m => m.uniforms; dt = Math.min(dt, .05); this.dt = dt; { const g = this.g, m = clamp(g.m); this.real = (this.real || 0) + dt; this.t += dt * (1 - .92 * m + this.burst * 1.6); this.burst *= Math.exp(-dt * 1.9); }  // held, time itself slows down; let go, it rushes to catch up
    if (this.tl && !this.still) this.drive(dt); const t = this.t; this.tick.value = t;
    const p = this.pt, ez = 1 - Math.exp(-dt * 4); p.x += (p.tx - p.x) * ez; p.y += (p.ty - p.y) * ez; this.uPt.value.set(p.x, p.y);
    const raw = this.lz === undefined ? 0 : (this.lz - S.z) / Math.max(dt, .001); this.lz = S.z; if (!this.still) this.v += (raw - this.v) * (1 - Math.exp(-dt * 9)); const v = this.v;
    let speed = Math.max(1 - Math.exp(-Math.abs(v) / 2300), S.hyper * .94); this.flow = (this.flow + dt * S.hyper * S.hyper * this.way * (this.calm ? 0 : 2600)) % 900; this.rise = 3000 * (Math.exp(4.2 * S.away) - 1) / (Math.exp(4.2) - 1);  // how far on past the last world, in even steps to the eye
    // no light speed while the Earth is in view, however fast the scroll
    { const e = this.earth, d = e ? S.z - e.z : 1e5, q = ss(3800, 2950, d) * (1 - ss(.80, 1, S.away)) * (1 - S.fin); this.calmE = q; speed *= 1 - .9 * q; this.way += ((this.dir || 1) - this.way) * (1 - Math.exp(-dt * 4)); }
    if (this.calm) speed *= .12; this.speed = speed;
    this.sound?.update(this.near, speed); this.beat.value = this.sound?.level || 0; const bt = this.beat.value;
    const mu = this.listen(dt), gr = this.weight(dt);
    // colours drift from one world to the next
    let fi = 0; while (fi < this.n && S.z < this.zs[fi + 1]) fi++; const f = fi + clamp((this.zs[fi] - S.z) / (this.zs[fi] - this.zs[fi + 1])), k = ss(.25, .85, f - fi);
    this.cur.forEach((c, j) => c.copy(this.pal[fi][j]).lerp(this.pal[fi + 1][j], k));
    const hole = Math.max(S.intro, S.fin), space = 1 - hole; this.quiet = Math.max(...this.near);
    const sky = 1 - mu.w * mu.st.stars * clamp(.60 - mu.e, 0, .6) * 2.2;  // a breakdown empties the sky
    U(this.far.material).uO.value = space * (1 - S.hyper) * sky; this.far.visible = this.field.visible = space > .002; U(this.field.material).uO.value = space * (1 - speed * .6) * (1 - S.hyper) * sky;
    // camera
    const sway = this.calm ? 0 : 1; cam.position.set(p.x * .55 + Math.sin(t * .21) * .12 * sway, p.y * .4 + Math.cos(t * .17) * .1 * sway, S.z);
    cam.rotation.set(p.y * .018 + (Math.sin(t * 31) * speed * .0016) * sway, -p.x * .024 + Math.sin(t * 27) * speed * .0016 * sway, (Math.sin(f * Math.PI * 2) * .10 + clamp(v / 9000, -.12, .12)) * sway * space);
    cam.fov = this.fov0 + speed * speed * 24 - (mu.ten * 5.5 * mu.st.pull - mu.kick * 3.2) * mu.w - (clamp(gr.m) * 8 - this.burst * 9) * sway; cam.rotation.z += Math.sin(this.real * .35) * .05 * clamp(gr.m) * sway; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // flying stars
    const w = U(this.warp.material); w.uZ.value = S.z - this.flow; w.uRise.value = 0; w.uThin.value = S.hyper; this.flow = (this.flow + dt * (mu.ten * 130 * mu.st.pull + mu.kick * 760) * mu.w * (this.calm ? 0 : 1) + dt * this.burst * 1500 * sway) % 900; w.uStretch.value = clamp(v * .034 + mu.kick * mu.w * 46 + this.burst * 110 + S.hyper * S.hyper * this.way * 400, -420, 420) * (1 - .94 * this.calmE) * (this.calm ? .1 : 1); w.uO.value = clamp(1 - S.intro) * (1 - S.fin) * (1 - Math.max(...this.near) * (1 - Math.max(speed, this.burst, mu.w * Math.max(mu.kick * .9, mu.ten * .35)))) * sky; this.warp.visible = w.uO.value > .002;
    // roadside objects
    for (const it of this.items) { const d = S.z - it.z, on = d > -(it.back || 90) && d < it.far && space > .002; it.o.visible = on; if (!on) continue; let o = ss(it.far, it.far * .62, d) * it.op * space; if (it.sky) o *= ss(0, 1.4, t - (it.sky.born ?? t)); if (it.pass !== undefined) o *= 1 - this.quiet; for (const m of it.m) if (m.transparent) m.uniforms.uO.value = o; if (it.keep) it.o.scale.setScalar(1000 * Math.max(.001, ss(it.far, it.far * .8, d) * space)); if (it.solid) it.o.scale.setScalar(Math.max(.001, ss(it.far, it.far * .55, d))); }
    // satellites hold their orbits, all drifting the same way along the curve of the Earth
    if (this.sats) { const wide = this.w / this.h, hf = Math.tan(this.fov0 * Math.PI / 360) * wide * 1.22, tt = this.calm ? 0 : t; for (const q of this.sats) { const x = ((q.at + tt * q.sp) % 1 * 2 - 1) * hf; q.o.visible = q.d - 11 - this.rise > 4; if (q.d === 330) q.o.scale.setScalar(this.tall ? .30 : .62); q.o.position.set(x * q.d, (-(this.tall ? q.ht : q.hw) + x * q.sl - x * x * .10) * q.d, -q.d + 11 + this.rise + (S.away > 0 ? Math.min(0, S.z - this.earth.z - 9) : 0)); } }
    if (this.earth) { const E = this.earth, on = E.g.visible, J = this.iss; if (!on || S.home >= 1) this.guest = !!J?.ready; if (on && this.guest && S.home < 1) { const p = J.tick(this.clock()), k = S.home, w = ((E.home[1] - p.lon + 540) % 360 + 360) % 360 - 180; E.at = [p.lat + (E.home[0] - p.lat) * k, p.lon + w * k]; } else E.at = E.home;
      if (on) this.orbit(S.z - E.z, cam); this.flyby(cam); this.lamp(); }
    // artwork
    const L = this.lay; let act = -1; { const i = this.near.indexOf(Math.max(...this.near)); this.uText.value.x = this.tall ? .5 : .5 - this.worlds[i].side * .21; }
    this.worlds.forEach((W, i) => {
      W.slab.visible = false; const s = S.z - W.z, show = ss(150, 26, s) * ss(1.2, 5.5, s), fin = S.fin, left = false; let o = show; W.melt = 0;
      this.near[i] = ss(120, 14, s) * ss(-4, 7, s); const on = o > .002 || fin > .01; W.g.visible = on; W.near.value = this.near[i]; if (this.near[i] > .5) act = i;
      if (!on) return; const far = ss(13, 60, s), out = ss(9, 2, s), q = this.calm ? 0 : 1;
      if (fin > .01) { // the closing orbit
        const k = this.uniq.indexOf(i); if (k < 0) { W.g.visible = false; return; } const a = k / this.uniq.length * 6.2832 + .9 + t * .085 * q + p.x * .3, rx = this.tall ? 5.0 : Math.min(15, 6.6 * this.w / this.h), z = Math.sin(a); o = ss(.35, 1, fin); const D = 24, tn = Math.tan(cam.fov * Math.PI / 360), hy = d => cam.position.y + (this.tall ? .25 : .23) * tn * d;  // the height of the black hole's centre at a given depth
        W.g.position.set(Math.cos(a) * rx, (hy(29) + (this.tall ? .4 : .9)) / 2 - z * (hy(29) - (this.tall ? .4 : .9)) / 2 + Math.cos(a) * 1.5, S.z - D + z * 5);
        // behind the hole each cover is drawn in, runs like liquid, and takes its shape again on the far side
        const u = W.art.material.uniforms, dx = W.g.position.x - cam.position.x, dy = W.g.position.y - hy(D - z * 5); W.melt = (1 - clamp((Math.hypot(dx, dy) - (this.tall ? .5 : .9)) / (this.tall ? 4.2 : 8.4))) * ss(.25, -.25, z) * o; W.g.scale.multiplyScalar(1 + .45 * W.melt); u.uC2.value.set(cam.position.x, hy(D - z * 5), W.g.position.z); u.uSpan.value = this.tall ? 3.4 : 4.6; W.g.scale.setScalar((this.tall ? 3.1 : 4.1) * (.8 + .2 * ss(-1, 1, z)) * (.6 + .4 * o)); W.g.rotation.set(0, -Math.cos(a) * .35 + p.x * .15, 0);
      } else {
        W.g.scale.setScalar(L.s * (1 + bt * .025 + mu.kick * mu.w * .045 - mu.ten * mu.w * .03)); W.g.position.set(W.side * L.x * (1 + out * .7), L.y + Math.sin(t * .6 + i) * .07 * q + out * (this.tall ? 5 : .6), W.z);
        W.g.rotation.set(-p.y * .16 + Math.sin(t * .43) * .025 * q, -W.side * (this.tall ? .05 : .20) + p.x * .22 + Math.sin(t * .37) * .05 * q - W.side * far * 1.5, W.side * far * .35);
      }
      // covers arrive almost at once, then stay slightly see-through
      W.art.material.uniforms.uO.value = GLASS * (fin > .01 ? o : left ? 1 : ss(150, 132, s) * ss(1.2, 2.4, s)); W.slab.children[0].visible = false; W.art.material.uniforms.uMelt.value = W.melt; W.slab.visible = true; W.slab.position.copy(W.g.position); W.slab.quaternion.copy(W.g.quaternion); W.slab.scale.copy(W.g.scale); 
    });
    if (act !== this.active) { this.active = act; this.on.active?.(act); }
    // render
    const R = this.r;
    this.holeBlit.visible = hole > .002;
    if (hole > .002) { const h = U(this.holeMat); h.uD.value = S.d; h.uInc.value = S.inc; const open = !(S.fin > 0); const fl = open ? ss(24, 9, S.d) : 0; h.uFall.value = fl; h.uFov.value = Math.tan(this.fov0 * Math.PI / 360) * (open ? (this.tall ? .62 : .42 * Math.max(1, 1.5 / (this.w / this.h))) * lens(S.d) : 1); h.uPt.value.set(p.x, p.y); const asp = this.w / this.h; h.uShift.value.set(open ? (this.tall ? asp * .42 : asp * .70) * S.shift : 0, (open ? (this.tall ? .34 : .17) : (this.tall ? .25 : .23)) * S.shift); h.uStars.value = I.stars; h.uDisc.value = I.disc * (S.fin > 0 ? .85 : 1); h.uD.value *= S.fin > 0 ? (this.tall ? 1.35 : 1) : (this.tall ? .92 : .92); U(this.holeBlit.material).uO.value = hole; if (!this.mobile || this.still || Math.abs(this.pv) > 1e-5 || I.disc < 1 || (this.odd = !this.odd)) this.pass(this.holeMat, this.holeRT); }
    R.setRenderTarget(this.rt); R.clear(); R.render(this.scene, cam);
    let src = this.rt; this.down.forEach((d, i) => { const m = U(this.dm); m.uM.value = src.texture; m.uPx.value.set(1 / src.width, 1 / src.height); m.uTh.value = i ? 0 : .85; this.pass(this.dm, d); src = d; });
    for (let i = this.up.length - 1; i >= 0; i--) { const a = this.up[i], m = U(this.dm); m.uM.value = this.down[i].texture; m.uPx.value.set(0, 0); m.uTh.value = 0; this.pass(this.dm, a); const u = U(this.um); u.uM.value = src.texture; u.uPx.value.set(.5 / src.width, .5 / src.height); u.uK.value = .92; this.pass(this.um, a); src = a; }
    const F = U(this.fm); F.uM.value = this.rt.texture; F.uG.value = src.texture; F.uWarp.value = ss(.10, 1, speed) * space; { const o = S.fin > 0 || S.intro >= 1 ? 1 : S.open; F.uOpen.value.set(o >= 1 ? 9 : .013 * Math.exp(4.95 * o), ss(.60, .98, o)); } F.uFade.value = I.fade; F.uTint.value.copy(this.cur[1]).lerp(WHITE, .45); F.uSharp.value = .45 * space - .12 * hole; F.uBloom.value = hole > .5 ? .095 + bt * .06 : .07 + bt * .02 + mu.kick * mu.w * .05; this.bend(F, mu, gr); this.pass(this.fm, null);
    // the artwork goes on last, straight to the screen: no blur, bloom, grain or stars over it
    const sl = this.worlds.filter(W => W.slab.visible).sort((a, b) => a.slab.position.z - b.slab.position.z); sl.forEach((W, i) => { W.slab.children[0].renderOrder = i * 2; W.slab.children[1].renderOrder = i * 2 + 1; }); if (sl.length && I.fade > .5) R.render(this.front, cam);
    this.on.frame?.(this);
  }
  // the music's shape at this second: energy, the build before a drop, and the drop itself
  listen(dt) {
    const M = this.song, S = this.S, live = this.still ? this.fake : this.sound?.now?.(), now = this.feat.score ? live : null, C2 = now && SCORE[now.id], z = 1 - Math.exp(-dt * 2.2);
    if (live && this.feat.pulse && this.active >= 0 && !S.fin) for (const [T, k] of PULSE[live.id] || []) { const d = live.t - T; if (d >= 0 && d < .35 && this.lastPulse !== live.id + T) { this.lastPulse = live.id + T; Object.assign(this.rings[0], { t: d, k: k * 1.25 }); } else if (d < 0 || d > 3) { if (this.lastPulse === live.id + T) this.lastPulse = ''; } }
    if (!C2) { M.w += (0 - M.w) * z; M.ten += (0 - M.ten) * z; M.kick *= Math.exp(-dt * 2); }
    else {
      const t = now.t, x = clamp(t * 2, 0, C2.e.length - 1.001), i = Math.floor(x), v = k => parseInt(C2.e[k], 36) / 35, e = v(i) + (v(i + 1) - v(i)) * (x - i); M.st = STYLE[now.id];
      let since = 99, ten = 0, k = 1, at = -1; C2.drops.forEach(([T, lead, w], j) => { if (t >= T && t - T < since) { since = t - T; k = w; at = j; } const L = Math.min(lead + 2, 9); if (t < T && T - t < L) ten = Math.max(ten, Math.pow(1 - (T - t) / L, 1.5) * w); });
      const q = this.still ? 1 : z, w = now.w * (1 - S.intro) * (1 - S.fin * .6); M.w += (w - M.w) * q; M.e += (e - M.e) * (this.still ? 1 : 1 - Math.exp(-dt * 5)); M.ten += (ten - M.ten) * (this.still ? 1 : 1 - Math.exp(-dt * (ten < M.ten ? 9 : 4)));
      M.kick = since < 6 ? Math.exp(-since * 1.5) * k : 0;
    }
    this.mus.value = clamp(1 + M.w * M.st.light * ((M.e - .62) * (M.e < .62 ? 1.35 : .85) + M.kick * .38 - M.ten * .12), .34, 1.6); if (this.calm) M.kick *= .3; return M;
  }
  // press and hold: waves of gravity leave the finger on the beat of the music, stronger the longer you hold
  weight(dt) {
    const g = this.g; if (this.still) return g; const lv = this.sound?.level || 0; g.av = (g.av || 0) + (lv - (g.av || 0)) * (1 - Math.exp(-dt * 3)); g.wait = (g.wait || 0) + dt;
    if (g.on) { g.age += dt; const hit = lv > g.av + .09 && lv >= (g.lv || 0); if (g.wait > .85 || (g.wait > .36 && hit)) this.wave(.50 + .45 * clamp(g.age / 3)); }
    g.lv = lv; return g;
  }
  wave(k) { const g = this.g, i = 1 + (this.nw = ((this.nw ?? -1) + 1) % 5); Object.assign(this.rings[i], { x: g.x, y: g.y, t: 0, k: k * (this.calm ? .4 : 1), a: (this.turn = (this.turn || 0) + 1.1) }); g.wait = 0; try { navigator.vibrate?.(k > 1 ? 18 : 7); } catch {} }
  bend(F, mu, g) {
    const k = this.calm ? .35 : 1, at = this.active >= 0 && this.S.fin === 0, cx = at && !this.tall ? .5 + this.worlds[this.active].side * .215 : .5, cy = at ? (this.tall ? .68 : .51) : .5;  // a build gives the cover weight: space bends around it
    // the pulse leaves from the very centre of the cover on screen, and crosses the artwork first
    { const r = this.rings[0], A = this.active, W = at && this.worlds[A]; if (W) { const P = (this.pv3 ||= new V3()).copy(W.g.position), D = Math.max(1, this.cam.position.z - P.z); P.project(this.cam); r.x = P.x / 2 + .5; r.y = P.y / 2 + .5; r.size = W.g.scale.x / (2 * D * Math.tan(this.cam.fov * Math.PI / 360)); } else { r.x = cx; r.y = cy; }
      const s = !W || r.t > 3 ? 0 : r.k * Math.exp(-r.t * 1.1) * ss(0, .05, r.t + .02) * k; this.scr.value.set(this.canvas.width, this.canvas.height, r.size || 1); this.worlds.forEach((w, i) => w.art.material.uniforms.uPulse.value.set((.02 + r.t * .62) / (r.size || 1), i === A ? s : 0)); }
     const size = (this.phone ? .13 : .16) * (1 + .18 * clamp((g.m - .8) * 2)), well = this.S.fin > 0 ? 0 : mu.w * mu.st.bend * mu.ten * mu.ten * (at ? .26 : .10) * k; F.uMass.value[0].set(g.x, g.y, size * Math.max(0, g.m) * k, ss(.08, .5, g.m)); F.uTime.value.set(this.calm ? 0 : clamp(g.m), this.burst * this.burst * (this.calm ? 0 : 1), 0, this.real); F.uMass.value[1].set(cx, cy, well, 0);
    this.rings.forEach((q, i) => { q.t += this.still ? 0 : this.dt; const s = q.t > 3 ? 0 : q.k * Math.exp(-q.t * (i ? 1.25 : 1.1)) * ss(0, .08, q.t + .02); F.uRing.value[i].set(q.x, q.y, .015 + q.t * (i ? .70 : .62), s * k); });
    const T = Math.tan(this.cam.fov * Math.PI / 360); this.hand.value.set((g.x * 2 - 1) * T * this.w / this.h, (g.y * 2 - 1) * T, size * 2 * T, clamp(g.m, -.18, 1) * k);
  }
  hold(x, y) { const g = this.g; if (g.on || !this.feat.hold) return; g.on = true; g.age = 0; g.x = x / this.w; g.y = 1 - y / this.h; this.trip?.kill(); this.trip = null; this.felt = true; this.wave(.55); }
  drag(x, y) { this.g.x = x / this.w; this.g.y = 1 - y / this.h; }
  release() { const g = this.g; if (!g.on) return; g.on = false; const k = clamp(g.age / 2.5); this.wave(1.05 + .75 * k); this.sound?.drop(.3 + .7 * k); }
  // light the visitor's place on the globe
  shine(v) { const [a, o] = v || [0, 0], R = Math.PI / 180, m = this.mine.value; m.set(Math.cos(a * R) * Math.cos(o * R), Math.cos(a * R) * Math.sin(o * R), Math.sin(a * R), v ? 1 : 0); }
  // one still picture of a world, any size, drawn into a canvas the caller owns
  portrait(i, W, H, x) {
    const S = { ...this.S }, k = { pr: this.pr, sharp: this.sharp, hq: this.hq, still: this.still, v: this.v, lz: this.lz, fade: this.I.fade, m: this.g.m, act: this.active, burst: this.burst }, fr = this.on.frame, rg = this.rings.map(q => q.k); this.on.frame = null;
    this.force = [W / 2, H / 2]; this.pr = this.sharp = 2; this.still = true; this.fake = null; Object.assign(this.S, { z: this.zs[i + 1] + 11, intro: 0, fin: 0, away: 0, hyper: 0, open: 1, d: 1.35, iss: 1, home: 1 }); this.v = 0; this.lz = undefined; this.I.fade = 1; this.g.m = 0; this.burst = 0; this.rings.forEach(q => { q.k = 0; });
    this.near.fill(0); try { this.resize(); this.lay.y -= this.lay.s * .10; this.lay.s *= .94; this.frame(0); this.frame(0); x.drawImage(this.canvas, 0, 0, W, H); }
    finally { this.force = null; Object.assign(this.S, S); Object.assign(this, { pr: k.pr, sharp: k.sharp, still: k.still, v: k.v, lz: k.lz }); this.I.fade = k.fade; this.g.m = k.m; this.burst = k.burst; this.rings.forEach((q, j) => { q.k = rg[j]; }); this.on.frame = fr; this.resize(); this.frame(0); }
  }
  // follow the scroll like something with mass: critically damped, no jerks
  drive(dt) {
    const w = this.calm ? 30 : this.mobile ? 7.5 : 5.2, x = this.prog - this.goal, e = Math.exp(-w * dt), k = (this.pv + w * x) * dt;
    this.prog = this.goal + (x + k) * e; this.pv = (this.pv - w * k) * e; this.tl.progress(clamp(this.prog)); this.idle += dt;
    // gravity: stop close to a song and it draws you in
    if (!this.calm && !this.trip && !this.held && this.idle > .5 && this.idle < 9) { this.idle = 9; const T = this.goal * this.total; this.legs.forEach(([a, b], i) => { if (T > b - 51 && T < b + 4) this.travel(i); });
      if (T > this.stops[this.n] - 100 && T < this.stops[this.n] - 6 && this.dir > 0) this.travel(this.n); }
  }
  // time a few real frames behind the loader and pick the sharpest size that stays smooth
  tune() {
    const S = this.S, gl = this.r.getContext(), px = new Uint8Array(4), z = S.z, it = S.intro; S.intro = 0; S.z = -LEG + 11; this.still = true;
    const go = () => { this.frame(.016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
    // visit every world once, so nothing has to load mid-flight
    for (let i = 0; i < this.n; i++) for (const back of [320, 11]) { S.z = this.zs[i + 1] + back; go(); }
    S.z = -LEG + 11; go(); const t0 = performance.now(); let n = 0; while (n < 5 && performance.now() - t0 < 700) { go(); n++; } const ms = (performance.now() - t0) / n;
    if (this.mobile && ms > 34) this.sharp = Math.min(this.sharp, 2); if (ms > 12) { this.pr = Math.max(this.floor, this.pr * Math.sqrt(12 / ms)); this.resize(); }
    S.z = z; S.intro = it;
    if (it) { Object.assign(this.I, { stars: 1, disc: 1 }); go(); const t1 = performance.now(); go(); go(); const m2 = (performance.now() - t1) / 2; Object.assign(this.I, { stars: 0, disc: 0 }); if (m2 > 13) { this.hq = Math.max(.6, this.hq * Math.sqrt(13 / m2)); this.resize(); } }
    this.still = false; this.lz = undefined; this.v = 0;
  }
  run() {
    let last = performance.now(), acc = 0, n = 0;
    const loop = now => { this.raf = requestAnimationFrame(loop); if (document.hidden) { last = now; return; } const d = now - last; last = now; this.frame(d / 1000);
      // keep it smooth: lower the resolution if frames run long
      if (d < 200 && !this.locked) { acc += d; if (++n === 50) { const avg = acc / n, b = this.before; this.before = null;
        // a phone in low power mode runs at 30 frames whatever we do: if a lower resolution did not help, take it back and leave it
        if (this.mobile && b && avg > b.avg * .92) { if (avg < 36) { this.pr = b.pr; this.hq = b.hq; this.resize(); } this.locked = avg < 36; }
        else if (avg > 23) { if (this.mobile) this.before = { avg, pr: this.pr, hq: this.hq }; if (Math.max(this.S.intro, this.S.fin) > .5 && this.hq > .5) { this.hq = Math.max(.5, this.hq * .82); this.resize(); } else if (this.pr > this.floor) { this.pr = Math.max(this.floor, this.pr * clamp(Math.sqrt(16 * n / acc), .72, .93)); this.resize(); } } acc = n = 0; } } };
    this.raf = requestAnimationFrame(loop);
    addEventListener('pointermove', e => { if (this.mobile && e.pointerType !== 'mouse') return; this.pt.tx = e.clientX / this.w * 2 - 1; this.pt.ty = 1 - e.clientY / this.h * 2; if (e.pointerType === 'mouse') { const h = e.target.closest?.('a,button,canvas,dialog') ? -1 : this.pick(e); if (h !== this.hov) { this.hov = h; document.documentElement.style.cursor = h >= 0 ? 'pointer' : ''; } } }, { passive: true });
    for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, () => { this.trip?.kill(); this.trip = null; this.idle = 0; if (e === 'touchstart') this.held = true; }, { passive: true });
    for (const e of ['touchend', 'touchcancel']) addEventListener(e, () => { this.held = false; this.idle = 0; }, { passive: true });
  }
  pick(e) {
    const rc = this.rc ||= new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(e.clientX / this.w * 2 - 1, 1 - e.clientY / this.h * 2), this.cam);
    const h = rc.intersectObjects(this.worlds.filter(W => W.g.visible && W.melt < .5 && W.art.material.uniforms.uO.value > .4).map(W => W.art)); return h.length ? h[0].object.userData.song : -1;
  }
}
