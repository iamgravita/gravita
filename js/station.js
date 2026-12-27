// The International Space Station: NASA's own model of it, where it really is at this second.
import * as THREE from 'three';
import { json2satrec, propagate, gstime, eciToGeodetic } from './orbit.js';
import { below } from './where.js';
import { MeshoptDecoder } from './unpack.js';
const V3 = THREE.Vector3, D = 180 / Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// a stored orbit, used until (or if) the tracking network's latest one cannot be had
const STORED = { OBJECT_NAME: 'ISS (ZARYA)', OBJECT_ID: '1998-067A', EPOCH: '2026-12-26T16:04:20.616384', MEAN_MOTION: 15.50007816, ECCENTRICITY: .0006566, INCLINATION: 51.6322, RA_OF_ASC_NODE: 67.3895, ARG_OF_PERICENTER: 170.3643, MEAN_ANOMALY: 189.7473, EPHEMERIS_TYPE: 0, CLASSIFICATION_TYPE: 'U', NORAD_CAT_ID: 25544, ELEMENT_SET_NO: 999, REV_AT_EPOCH: 60159, BSTAR: .00010664, MEAN_MOTION_DOT: 5.637e-5, MEAN_MOTION_DDOT: 0 };
const KEY = 'gravita-iss', HOURS = 3;

export class Station {
  constructor() { this.sat = json2satrec(STORED); this.at = null; }
  // the newest measured orbit, asked for at most every few hours
  async latest() {
    let kept; try { kept = JSON.parse(localStorage.getItem(KEY)); } catch {}
    if (kept?.e && Date.now() - kept.t < HOURS * 36e5) return this.use(kept.e);
    try { const r = await fetch('https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=JSON', { signal: AbortSignal.timeout?.(12000) }), [e] = await r.json(); if (!this.use(e)) throw 0; try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), e })); } catch {} }
    catch { if (kept?.e) this.use(kept.e); }
  }
  use(e) { try { const s = json2satrec(e), p = propagate(s, new Date()); if (!p?.position || !isFinite(p.position.x)) return false; this.sat = s; this.live = true; return true; } catch { return false; } }
  fix(ms) { const d = new Date(ms), p = propagate(this.sat, d); if (!p?.position) return null; const g = eciToGeodetic(p.position, gstime(d)), v = p.velocity; return { lat: g.latitude * D, lon: g.longitude * D, alt: g.height, vel: Math.hypot(v.x, v.y, v.z) * 3600 }; }
  // where it is, and which way it is heading over the ground
  tick(ms) {
    const a = this.fix(ms), b = a && this.fix(ms + 2000); if (!b) return this.at; const dl = ((b.lon - a.lon + 540) % 360 - 180) * Math.cos(a.lat / D); a.az = Math.atan2(dl, b.lat - a.lat); return this.at = a;
  }
  words() {
    const p = this.at; if (!p) return null; let us = false; try { us = /^en-US|^es-US/.test(navigator.language); } catch {}
    const n = x => Math.round(x).toLocaleString('en-US'); return { over: `Over ${below(p.lat, p.lon)}`, how: us ? `${n(p.alt * .621371)} miles up, ${n(p.vel * .621371)} mph` : `${n(p.alt)} km up, ${n(p.vel)} km/h` };
  }

  async load(file, r, env, calmly) {
    const buf = await (await fetch(file)).arrayBuffer(), v = new DataView(buf), n = v.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), bin = 28 + n, views = [];
    const rest = () => new Promise(q => setTimeout(q));
    const view = i => { if (views[i]) return views[i]; const b = J.bufferViews[i], x = b.extensions?.EXT_meshopt_compression; if (!x) return views[i] = new Uint8Array(buf, bin + (b.byteOffset || 0), b.byteLength); const out = new Uint8Array(x.count * x.byteStride); MeshoptDecoder.decodeGltfBuffer(out, x.count, x.byteStride, new Uint8Array(buf, bin + (x.byteOffset || 0), x.byteLength), x.mode, x.filter); return views[i] = out; };
    const T = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, K = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
    const acc = i => { const a = J.accessors[i], b = J.bufferViews[a.bufferView], u = view(a.bufferView), A = T[a.componentType], k = K[a.type], st = (b.byteStride || b.extensions?.EXT_meshopt_compression?.byteStride || 0), w = k * A.BYTES_PER_ELEMENT, off = a.byteOffset || 0; let o;
      if (!st || st === w || k === 1) o = new A(u.buffer, u.byteOffset + off, a.count * k).slice(); else { o = new A(a.count * k); const s = new A(u.buffer, u.byteOffset + off, Math.floor((u.byteLength - off) / A.BYTES_PER_ELEMENT)), q = st / A.BYTES_PER_ELEMENT; for (let e = 0; e < a.count; e++) for (let c = 0; c < k; c++) o[e * k + c] = s[e * q + c]; }
      return new THREE.BufferAttribute(o, k, !!a.normalized); };
    const tex = {}, pic = async (i, srgb) => { if (i === undefined) return null; if (tex[i]) return tex[i]; const t0 = J.textures[i], im = J.images[t0.extensions?.EXT_texture_webp?.source ?? t0.source], blob = new Blob([view(im.bufferView)], { type: im.mimeType }); let img;
      try { img = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { img = await new Promise((ok, no) => { const q = new Image(), u = URL.createObjectURL(blob); q.onload = () => { URL.revokeObjectURL(u); ok(q); }; q.onerror = no; q.src = u; }); }
      const t = new THREE.Texture(img); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; await calmly(img); r.initTexture(t); return tex[i] = t; };
    const mats = []; for (const m of J.materials) { const p = m.pbrMetallicRoughness || {}, mr = await pic(p.metallicRoughnessTexture?.index);
      mats.push(new THREE.MeshStandardMaterial({ name: m.name, map: await pic(p.baseColorTexture?.index, true), color: new THREE.Color().setRGB(...(p.baseColorFactor || [1, 1, 1]).slice(0, 3)), roughnessMap: mr, metalnessMap: mr, roughness: mr ? .85 : Math.max(.42, p.roughnessFactor ?? .5), metalness: p.metallicFactor ?? 1, normalMap: await pic(m.normalTexture?.index), normalScale: new THREE.Vector2(.8, .8), side: THREE.DoubleSide, alphaTest: m.alphaMode === 'MASK' ? m.alphaCutoff ?? .5 : 0, ...env })); }
    const g = new THREE.Group();
    for (const N of J.nodes) { if (N.mesh === undefined) continue; const M = new THREE.Matrix4(); if (N.matrix) M.fromArray(N.matrix); else M.compose(new V3(...(N.translation || [0, 0, 0])), new THREE.Quaternion(...(N.rotation || [0, 0, 0, 1])), new V3(...(N.scale || [1, 1, 1])));
      for (const p of J.meshes[N.mesh].primitives) { await rest(); const q = new THREE.BufferGeometry(); q.setAttribute('position', acc(p.attributes.POSITION)); if (p.attributes.NORMAL !== undefined) q.setAttribute('normal', acc(p.attributes.NORMAL)); if (p.attributes.TEXCOORD_0 !== undefined) q.setAttribute('uv', acc(p.attributes.TEXCOORD_0)); q.setIndex(acc(p.indices));
        const m = mats[p.material]; if (!q.attributes.normal) m.flatShading = true; const o = new THREE.Mesh(q, m); o.applyMatrix4(M); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; g.add(o); } }
    g.updateMatrixWorld(true); const c = new THREE.Box3().setFromObject(g).getCenter(new V3()), out = new THREE.Group(), side = {}, wing = {}, v0 = new V3(); this.wings = []; this.joints = [];
    // the outer truss turns on its joint, and each pair of solar wings on its own axis, as the real ones do to follow the sun
    const JOINT = 2.68, SPLIT = 4.0, mid = [3.4, 4.95], y0 = .685;
    for (const h of [-1, 1]) { const a = side[h] = new THREE.Group(); a.position.set(0, y0, 0); out.add(a); this.joints.push(a); mid.forEach((z, k) => { const w = wing[h * (k + 1)] = new THREE.Group(); w.position.set(0, 0, h * z); a.add(w); this.wings.push(w); }); }
    for (const o of [...g.children]) {
      const M = o.matrix.clone().premultiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z)), P = o.geometry.attributes.position, I = o.geometry.index.array, n = P.count, X = new Float32Array(n), Z = new Float32Array(n); let far = 0; for (let i = 0; i < n; i++) { v0.fromBufferAttribute(P, i).applyMatrix4(M); X[i] = v0.x; Z[i] = v0.z; if (Math.abs(v0.z) > JOINT) far++; }
      const put = (idx, to, sh) => { if (!idx.length) return; const q = o.geometry.clone(); if (idx !== I) q.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); const m = new THREE.Mesh(q, o.material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrix.copy(M).premultiply(new THREE.Matrix4().makeTranslation(...sh)); to.add(m); };
      if (!far) { put(I, out, [0, 0, 0]); continue; } await rest();
      const bins = {}; for (let i = 0; i < I.length; i += 3) { const x = Math.abs(X[I[i]] + X[I[i + 1]] + X[I[i + 2]]) / 3, z = (Z[I[i]] + Z[I[i + 1]] + Z[I[i + 2]]) / 3, h = z < 0 ? -1 : 1, a = Math.abs(z), k = a < JOINT ? 0 : x > .29 ? h * (a < SPLIT ? 1 : 2) : h * 3; (bins[k] ||= []).push(I[i], I[i + 1], I[i + 2]); }
      for (const k in bins) { const h = Math.sign(k), a = Math.abs(k); a === 0 ? put(bins[k], out, [0, 0, 0]) : a === 3 ? put(bins[k], side[h], [0, -y0, 0]) : put(bins[k], wing[k], [0, -y0, -h * mid[a - 1]]); }
    }
    out.scale.z = -1;  // the file is mirror-imaged: turned back, port and starboard are right and its lettering reads
    this.mats = mats; this.model = new THREE.Group(); this.model.add(out); this.model.visible = false; return this.model;
  }
  // turn the cells of every wing to the sun, given as seen from the station: [aft, up, left]
  face(x, y, z) { const b = Math.acos(clamp(z, -1, 1)), a = Math.atan2(x, -y); for (const j of this.joints) j.rotation.z = a; this.wings.forEach((w, i) => { w.rotation.x = i > 1 ? b + Math.PI : b; }); }
}

// light bounced off the planet, as seen in every shiny surface up there: bright Earth below, a thin blue edge, black above
export function glow(r) {
  const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 n=normalize(p);float d=n.y+.33;float a=.5+.5*sin(n.x*7.+n.z*3.)*sin(n.z*9.-n.x*2.);vec3 c=mix(vec3(.16,.27,.46),vec3(.42,.50,.60),a*.7);c=mix(vec3(.50,.72,1.),c,smoothstep(0.,-.22,d));c*=smoothstep(.02,-.03,d);gl_FragColor=vec4(c+vec3(.006,.008,.012),1.);}' }));
  s.add(m); const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, .01, .1, 40).texture; p.dispose(); m.geometry.dispose(); m.material.dispose(); return t;
}
