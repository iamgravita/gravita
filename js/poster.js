// A 1080 x 1920 picture of a world as it looks right now, with the song and the visitor's own time.
import { SKIES } from './skies.js';
export async function poster(engine, song, i, GLYPHS) {
  const W = 1080, H = 1920, M = 84, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  await Promise.all(['300 90px Jost', '400 34px Jost'].map(f => document.fonts.load(f).catch(() => {})));
  engine.portrait(i, W, H, x);
  const g = x.createLinearGradient(0, H * .56, 0, H); g.addColorStop(0, '#00000000'); g.addColorStop(.45, '#000000b0'); g.addColorStop(1, '#000000ee'); x.fillStyle = g; x.fillRect(0, H * .56, W, H * .44);
  const word = (px, py, w) => { x.save(); x.translate(px, py); x.scale(w / 796, w / 796); for (const [d, o] of GLYPHS) { x.save(); x.translate(o, 0); x.fill(new Path2D(d)); x.restore(); } x.restore(); };
  x.fillStyle = '#fff'; word((W - 300) / 2, 92, 300);
  // the title, with the open A of the covers
  const T = song.title.toUpperCase(); let s = 104; const width = z => { x.font = `300 ${z}px Jost, sans-serif`; return [...T].reduce((a, ch) => a + (ch === 'A' ? z * .66 : x.measureText(ch).width) + z * .15, 0); }; while (width(s) > W - 2 * M && s > 50) s -= 2;
  let px = M; const y = 1500; x.strokeStyle = '#fff'; x.lineWidth = s * .052; x.textBaseline = 'alphabetic';
  for (const ch of T) { if (ch === 'A') { const h = s * .7, w = s * .60; x.beginPath(); x.moveTo(px, y); x.lineTo(px + w / 2, y - h); x.lineTo(px + w, y); x.stroke(); px += s * .66 + s * .15; } else { x.fillText(ch, px, y); px += x.measureText(ch).width + s * .15; } }
  const line = (t, yy, z, col, w = 400) => { x.font = `${w} ${z}px Jost, sans-serif`; x.fillStyle = col; let q = z; while (x.measureText(t).width > W - 2 * M && q > 14) { q -= 1; x.font = `${w} ${q}px Jost, sans-serif`; } x.fillText(t, M, yy); };
  const sky = SKIES[song.world], d = new Date();
  line(song.release, y + 68, 36, song.colors[2]); if (sky) line(sky.name, y + 122, 32, '#ffffff');
  line(`${d.toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}, ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`, y + 172, 32, '#c9c7d4');
  line('gravita.space', y + 268, 36, '#ffffff'); if (sky) line(`Image: ${sky.credit}`, y + 318, 19, '#a5a3b3');
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('no picture')), 'image/png'));
}
