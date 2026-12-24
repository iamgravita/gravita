import { Engine } from './engine.js';
import { Sound } from './audio.js';
import { mount, gate } from './ui.js';
const D = window.GRAVITA, load = document.getElementById('load'), root = document.documentElement;
window.gsap.registerPlugin(window.ScrollTrigger);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
// a fixed unit, so phone toolbars sliding away never move the journey
let vw = innerWidth; const unit = () => root.style.setProperty('--vh', innerHeight / 100 + 'px'); unit();
addEventListener('resize', () => { if (innerWidth !== vw || !matchMedia('(pointer:coarse)').matches) { vw = innerWidth; unit(); } });
try {
  const sound = new Sound(D.songs, D.soundtrack), engine = new Engine(document.getElementById('space'), D, sound);
  engine.still = !!window.__still; window.gravita = engine;
  await engine.load(p => load.style.setProperty('--p', p));
  scrollTo(0, 0); engine.route(document.getElementById('track'));
  const held = !engine.still && await sound.auto(); engine.later?.();
  if (held) { load.classList.add('done'); await gate(); scrollTo(0, 0); }
  mount(document.getElementById('app'), { engine, sound });
  if (!engine.still) engine.run();
  if (engine.still) sound.auto(); document.addEventListener('visibilitychange', () => sound.rest(document.hidden));
  addEventListener('click', e => { if (sound.on && e.target.closest?.('a[href*="spotify.com"]')) sound.setOn(false); });
  load.classList.add('done');
} catch (e) {
  console.error(e); root.classList.add('flat'); load.classList.add('done');
  // no WebGL: a plain, fully working list of releases
  const el = document.getElementById('app'); el.innerHTML = '<h1></h1><p></p><ul></ul>';
  el.querySelector('h1').textContent = D.artist; el.querySelector('p').textContent = D.tagline;
  for (const s of D.songs) { const li = document.createElement('li'), im = new Image(), h = document.createElement('h2'), a = document.createElement('a'); im.src = s.cover; im.alt = ''; h.textContent = s.title; a.href = s.spotify; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Spotify'; li.append(im, h, a); el.querySelector('ul').append(li); }
}
