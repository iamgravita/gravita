import { Engine } from './engine.js';
import { Sound } from './audio.js';
import { mount, gate } from './ui.js';
const D = window.GRAVITA, load = document.getElementById('load'), root = document.documentElement;
window.gsap.registerPlugin(window.ScrollTrigger);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
// the window measured two ways: with a phone's toolbars showing (text lives there) and with them gone (the picture reaches there).
// Toolbars sliding away change neither, so they never move the journey; a real change of size always does.
const ruler = k => { const d = document.createElement('div'); d.setAttribute('aria-hidden', 'true'); d.style.cssText = `position:fixed;top:0;left:0;width:100%;height:100vh;height:100${k}vh;visibility:hidden;pointer-events:none;z-index:-1`; document.body.append(d); return d; };
const view = { small: ruler('s'), large: ruler('l') }; let engine, wait;
const unit = () => root.style.setProperty('--vh', (view.small.offsetHeight || innerHeight) / 100 + 'px'); unit();
const fit = () => { clearTimeout(wait); if (engine?.busyHand()) { wait = setTimeout(fit, 200); return; } const same = engine?.fits(); if (same) return; unit(); engine?.refit(); };
const ro = new ResizeObserver(() => { if (!engine) return unit(); clearTimeout(wait); wait = setTimeout(fit, 90); }); ro.observe(view.small); ro.observe(view.large);
try {
  const sound = new Sound(D.songs, D.soundtrack); const en = new Engine(document.getElementById('space'), D, sound, view); engine = en;
  engine.still = !!window.__still; window.gravita = engine;
  await engine.load(p => load.style.setProperty('--p', p));
  scrollTo(0, 0); engine.route(document.getElementById('track'));
  const held = !engine.still && await sound.auto(); engine.later?.();
  if (held) { load.classList.add('done'); await gate(); scrollTo(0, 0); }
  mount(document.getElementById('app'), { engine, sound });
  if (!engine.still) engine.run();
  if (engine.still) sound.auto(); document.addEventListener('visibilitychange', () => sound.rest(document.hidden));
  addEventListener('click', e => { if (sound.on && e.target.closest?.('a[href*="spotify.com"]')) sound.setOn(false); });
  load.classList.add('done'); engine.fitted = ''; fit(); setTimeout(() => { engine.fitted = ''; fit(); }, 900);
} catch (e) {
  console.error(e); root.classList.add('flat'); load.classList.add('done');
  // no WebGL: a plain, fully working list of releases
  const el = document.getElementById('app'); el.innerHTML = '<h1></h1><p></p><ul></ul>';
  el.querySelector('h1').textContent = D.artist; el.querySelector('p').textContent = D.tagline;
  for (const s of D.songs) { const li = document.createElement('li'), im = new Image(), h = document.createElement('h2'), a = document.createElement('a'); im.src = s.cover; im.alt = ''; h.textContent = s.title; a.href = s.spotify; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Spotify'; li.append(im, h, a); el.querySelector('ul').append(li); }
}
