// The weather as it is now. Clouds: NOAA's hourly mosaic of five geostationary weather satellites, in infrared, so it
// sees day and night alike. Temperature: the US National Weather Service. Both are open to read from any website;
// where they can't be reached, the page keeps its own cloud map and simply leaves the temperature out.
const NOAA = 'https://nowcoast.noaa.gov/geoserver/observations/satellite/ows?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=global_longwave_imagery_mosaic&STYLES=&SRS=EPSG:4326&BBOX=-180,-90,180,90&FORMAT=image/jpeg';
const picture = (src, ms) => new Promise((ok, no) => { const i = new Image(), t = setTimeout(() => { i.src = ''; no(new Error('slow')); }, ms); i.crossOrigin = 'anonymous'; i.onload = () => { clearTimeout(t); ok(i); }; i.onerror = () => { clearTimeout(t); no(new Error('blocked')); }; i.src = src; });

// infrared shows temperature: cold is bright. High cloud is far colder than the ground under it, so a cloud is
// whatever stands out as colder than its surroundings
export async function cloudsFrom(px, w, h, rest) {
  const gx = 48, gy = 24, bg = new Float32Array(gx * gy), out = new Uint8ClampedArray(w * h), cw = w / gx, ch = h / gy, H = new Uint32Array(256);
  for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
    H.fill(0); let n = 0; const x0 = (i - .8) * cw, x1 = (i + 1.8) * cw, y0 = Math.max(h * .105, (j - .5) * ch), y1 = Math.min(h * .895, (j + 1.5) * ch);
    for (let y = y0 | 0; y < y1; y += 4) for (let x = x0 | 0; x < x1; x += 4) { const v = px[((y * w) + ((x + w) % w)) * 4]; if (v < 250) { H[v]++; n++; } }
    let s = 0, k = 0; const q = n * .30; while (k < 255 && s < q) s += H[k++]; bg[j * gx + i] = n ? k : 120;
  }
  const at = (x, y) => { const u = x / cw - .5, v = Math.min(gy - 1.001, Math.max(0, y / ch - .5)), i = Math.floor(u), j = v | 0, a = u - i, b = v - j, g = (p, q) => bg[Math.min(gy - 1, q) * gx + ((p % gx) + gx) % gx]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
  let t0 = performance.now(); for (let y = 0; y < h; y++) {
    if (performance.now() - t0 > 7) { await new Promise(r => setTimeout(r, 9)); t0 = performance.now(); }  // a few rows at a time, so nothing on screen stutters
    const lat = 90 - (y + .5) / h * 180, edge = Math.min(1, Math.max(0, (70 - Math.abs(lat)) / 7));  // past 70 degrees the satellites can't see: the stored map takes over
    for (let x = 0; x < w; x++) { const o = y * w + x, v = px[o * 4], b = at(x, y), c = Math.min(1, Math.max(0, (v - b - 7) / Math.max(44, 206 - b))), live = v > 252 ? 0 : Math.pow(c, .72) * 255, r = rest ? rest[o * 4] : 0; out[o] = live * edge + r * (1 - edge); }
  }
  return out;
}
export async function liveClouds(w, rest) {
  const h = w / 2, i = await picture(`${NOAA}&WIDTH=${w}&HEIGHT=${h}&T=${Math.floor(Date.now() / 18e5)}`, 30000), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
  let old = null; if (rest) { x.drawImage(rest, 0, 0, w, h); old = x.getImageData(0, 0, w, h).data; } x.drawImage(i, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h); let lo = 255, hi = 0; for (let k = 0; k < d.data.length; k += 4004) { lo = Math.min(lo, d.data[k]); hi = Math.max(hi, d.data[k]); } if (hi - lo < 60) throw new Error('empty');
  const a = await cloudsFrom(d.data, w, h, old); for (let k = 0; k < a.length; k++) { d.data[k * 4] = d.data[k * 4 + 1] = d.data[k * 4 + 2] = a[k]; d.data[k * 4 + 3] = 255; } x.putImageData(d, 0, 0);
  c.over = ([lat, lon]) => { let s = 0, n = 0; const X = (lon + 180) / 360 * w, Y = (90 - lat) / 180 * h; for (let q = -5; q <= 5; q++) for (let p = -5; p <= 5; p++) { s += a[Math.min(h - 1, Math.max(0, Math.round(Y + q))) * w + ((Math.round(X + p) % w) + w) % w] || 0; n++; } return s / n / 255; };
  return c;
}
// the city that names the visitor's time zone; nothing more exact is known or asked
const CITY = { New_York: [40.71, -74.01], Detroit: [42.33, -83.05], Chicago: [41.88, -87.63], Denver: [39.74, -104.99], Boise: [43.62, -116.2], Phoenix: [33.45, -112.07], Los_Angeles: [34.05, -118.24], Anchorage: [61.22, -149.9], Honolulu: [21.31, -157.86], Indianapolis: [39.77, -86.16], Louisville: [38.25, -85.76], Puerto_Rico: [18.47, -66.11] };
export async function hereNow() {
  let k = ''; try { k = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop(); } catch {} if (!CITY[k]) return null; const [lat, lon] = CITY[k];
  const get = async u => { const r = await fetch(u, { headers: { accept: 'application/geo+json' } }); if (!r.ok) throw new Error(r.status); return r.json(); };
  const p = await get(`https://api.weather.gov/points/${(+lat).toFixed(2)},${(+lon).toFixed(2)}`), f = await get(p.properties.forecastHourly), n = Date.now(), q = f.properties.periods.find(k => +new Date(k.endTime) > n) || f.properties.periods[0];
  return { temp: `${q.temperature}°${q.temperatureUnit}`, sky: q.shortForecast.toLowerCase(), city: k.replace(/_/g, ' ') };
}
