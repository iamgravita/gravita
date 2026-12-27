import { SKIES, PASSING } from './skies.js';
import { place } from './earth.js';
import { poster } from './poster.js';
const { React, ReactDOM, htm, gsap } = window;
const html = htm.bind(React.createElement), { useState, useEffect, useRef } = React;
const D = window.GRAVITA;
// The GRAVITA wordmark, traced from the supplied logo: [outline, x offset]
const LAMBDA = 'M0 38.5L29.8 0L59.6 38.5H51.8L29.8 9.3L7.8 38.5Z';
export const GLYPHS = [
  ['M52.6 3.6C46 1.1 38 0 29.5 0C11 0 0 7.5 0 19.3C0 31.1 11 38.6 29.5 38.6C38.5 38.6 46.8 36.9 52.6 33V16.4H31.5V21.2H46.1V30.7C42 33 36.4 34.1 30 34.1C15 34.1 6.8 28.6 6.8 19.3C6.8 10 15 4.5 30 4.5C38 4.5 46 5.8 52.6 8.4Z', 0],
  ['M0 0H39.5C47 0 51.7 4.8 51.7 12C51.7 18.9 47 23.7 39.5 23.7H35L49.8 38.5H42.8L23.5 19.2H38.8C43 19.2 45.2 16.5 45.2 12C45.2 7.4 43 4.7 38.8 4.7H0Z', 133],
  [LAMBDA, 261.5], ['M0 0H7.8L29.8 29.2L51.8 0H59.6L29.8 38.5Z', 389.5], ['M0 0H7V38.5H0Z', 529], ['M0 0H52V4.7H29.7V38.5H22.7V4.7H0Z', 615], [LAMBDA, 736.5]];
const Wordmark = ({ tm }) => html`<svg class="wm" viewBox="0 0 796 38.6" role="img" aria-label="GRAVITA">
  ${GLYPHS.map(([d, x], i) => html`<g key=${i} transform=${`translate(${x} 0)`}><path d=${d} /></g>`)}
  ${tm && html`<text x="803" y="9">™</text>`}</svg>`;

// Titles follow the covers: wide capitals, with the crossless A of the wordmark
const Title = ({ text }) => html`<h2 aria-label=${text}><span aria-hidden="true">${[...text.toUpperCase()].map((c, i) => c === 'A' ? html`<svg key=${i} viewBox="0 0 66 70"><path d="M2.6 70L33 4L63.4 70"/></svg>` : c)}</span></h2>`;
const Icon = () => html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5l9 5.5-9 5.5z" /></svg>`;

const Listen = ({ url, title, plain, children }) => html`<p class=${plain ? 'links plain' : 'links'}><a class="main" href=${url} target="_blank" rel="noopener" aria-label=${`Listen to ${title} on Spotify`}>${!plain && html`<${Icon} />`}<span>Listen on Spotify</span></a>${children}</p>`;

// the visitor's own clock, beside the live Earth
const Now = () => { const [, t] = useState(0); useEffect(() => { const i = setInterval(() => t(x => x + 1), 10000); return () => clearInterval(i); }, []); return `${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} your time`; };

const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function Player({ i, song, sound }) {
  const cv = useRef(), tm = useRef(), [, tick] = useState(0), t = sound.songs[i], on = sound.playing(i);
  useEffect(() => { const f = () => tick(x => x + 1); sound.listeners.add(f); return () => sound.listeners.delete(f); }, []);
  useEffect(() => {
    let raf; const draw = () => {
      raf = requestAnimationFrame(draw); const c = cv.current; if (!c || c.closest('.panel').style.visibility === 'hidden') return;
      const w = c.clientWidth, h = c.clientHeight, r = Math.min(3, devicePixelRatio); if (c.width !== Math.round(w * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
      const x = c.getContext('2d'), P = t.peaks, N = Math.min(96, Math.floor(w / 4)), len = sound.length(i), at = sound.pos(i), f = len ? at / len : 0, live = sound.playing(i), sig = live ? 0 : `${w} ${f} ${len} ${!!P}`; if (sig && sig === c.sig) return; c.sig = sig; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
      for (let k = 0; k < N; k++) { const p = P ? P[Math.floor((k + .5) / N * P.length)] : .3, past = (k + .5) / N < f, a = Math.max(2 * r, p * p * h * r * .92 * (past && live ? 1 + sound.level * .25 : 1)), q = Math.round(k / N * c.width), b = Math.max(1, Math.round(1.6 * r)); x.fillStyle = past ? song.colors[2] : 'rgba(255,255,255,.36)'; x.fillRect(q, Math.round((c.height - a) / 2), b, Math.round(a)); }
      c.setAttribute('aria-valuenow', Math.round(f * 100)); const s = f || live ? clock(at) : clock(len); if (tm.current && tm.current.textContent !== s) tm.current.textContent = s;
    }; draw(); return () => cancelAnimationFrame(raf);
  }, []);
  if (!song.preview) return null;
  const seek = e => { const b = cv.current.getBoundingClientRect(); sound.seek(i, Math.min(.995, Math.max(0, (e.clientX - b.left) / b.width))); if (!sound.playing(i)) sound.toggle(i); };
  const key = e => { const d = { ArrowRight: 5, ArrowLeft: -5 }[e.key], n = sound.length(i); if (d && n) { e.preventDefault(); sound.seek(i, Math.min(.995, Math.max(0, (sound.pos(i) + d) / n))); } };
  return html`<div class="player"><button type="button" class=${`play${on && sound.slow ? ' slow' : ''}`} aria-label=${`${on ? 'Pause' : 'Play'} ${song.title}`} onClick=${() => sound.toggle(i)}>
    <svg viewBox="0 0 24 24" aria-hidden="true">${on ? html`<path d="M9 7v10M15 7v10" />` : html`<path d="M9 6.5l9 5.5-9 5.5z" />`}</svg></button>
    ${t.failed ? html`<p>This song could not load. Press play to try again.</p>` : html`<canvas ref=${cv} tabIndex="0" role="slider" aria-label=${`Position in ${song.title}`} aria-valuemin="0" aria-valuemax="100" onClick=${seek} onKeyDown=${key}></canvas><span class="time" ref=${tm}></span>`}</div>`;
}

export function App({ engine, sound }) {
  const [, redraw] = useState(0), on = sound.on, dlg = useRef(), hero = useRef(), bars = useRef(), hint = useRef(), iss = useRef(), pd = useRef(), [shot, setShot] = useState(null), [mine, setMine] = useState(() => { try { return JSON.parse(localStorage.getItem('gravita-light')); } catch { return null; } });
  useEffect(() => { if (!engine.feat.light) return; engine.shine(mine); try { mine ? localStorage.setItem('gravita-light', JSON.stringify(mine)) : localStorage.removeItem('gravita-light'); } catch {} }, [mine]);
  // the visitor's part of the world only, moved a little at random: never an exact place
  const light = () => { if (mine) return setMine(null); const [a, o] = place(), r = () => (Math.random() - .5) * 3; setMine([a + r(), o + r()]); };
  const print = async i => { setShot({ i }); pd.current.showModal(); await new Promise(r => setTimeout(r, 60)); try { const b = await poster(engine, D.songs[i], i, GLYPHS); setShot({ i, url: URL.createObjectURL(b), file: new File([b], `gravita-${D.songs[i].id}.png`, { type: 'image/png' }) }); } catch (e) { console.warn(e); setShot({ i, bad: true }); } };
  const closed = () => { if (shot?.url) URL.revokeObjectURL(shot.url); setShot(null); };
  useEffect(() => {
    const $ = s => document.querySelector(s), panels = [...document.querySelectorAll('.panel')], H = hero.current, end = $('.end'), nav = $('header');
    const show = (el, o, y = 0) => { const v = o > .015; if (v) { el.style.opacity = o; const g = engine.g, m = g.m; if (m) el.style.transform = `translate3d(${((g.x - .5) * 46 * m).toFixed(2)}px,${(y + (.5 - g.y) * 46 * m).toFixed(2)}px,0)`; else el.style.transform = engine.mobile ? `translate3d(0,${y.toFixed(2)}px,0)` : `translate(0,${Math.round(y)}px)`; } const s = v ? 'visible' : 'hidden'; if (el.style.visibility !== s) el.style.visibility = s; };
    const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    engine.on.frame = e => {
      const S = e.S; show(H, ss(23.5, 26.6, S.d) * S.intro, (27 - S.d) * 22);
      e.worlds.forEach((W, i) => { const s = S.z - W.z; show(panels[i], ss(24, 14.2, s) * ss(6.5, 9, s), (s - 11) * 7 * (s > 14 ? 1 : .35)); });
      { const s = e.near.length ? Math.max(...e.near) : 0; { const k = e.issShow || 0, el = iss.current; show(el, k); if (k > .015) { const n = Math.floor(e.clock() / 1000); if (n !== el.n) { el.n = n; const w = e.iss.words(); if (w) { const [, a, b] = el.children; if (a.textContent !== w.over) a.textContent = w.over; b.textContent = w.how; } } } }
        show(hint.current, e.felt || !e.feat.hold ? 0 : ss(0, 1, 1 - S.intro) * ss(.75, .95, S.open) * (1 - S.fin) * ss(.12, .0, s) * (S.away > 0 ? 0 : 1) * ss(.30, .15, e.iss?.model?.visible ? S.iss : 0)); }
      show(end, ss(.82, 1, S.fin) * ss(40, 25, S.d)); nav.classList.toggle('in', S.d < 22 || S.z < -10);
      if (bars.current && sound.track) bars.current.parentNode.style.setProperty('--t', sound.cur >= 0 && !sound.held ? sound.pos(sound.cur) / (sound.length(sound.cur) || 1) : sound.track.currentTime / (sound.track.duration || 1)); if (bars.current) bars.current.style.setProperty('--l', sound.on ? .35 + sound.level * 1.1 : .12);
    };
    engine.frame(0);
    const f = () => redraw(x => x + 1); sound.listeners.add(f);
    engine.on.weather = f;
    const go = instant => { const h = location.hash.slice(1), i = D.songs.findIndex(s => s.id === h); if (i >= 0) engine.travel(i, instant); return i >= 0; };
    const onHash = () => go(false); addEventListener('hashchange', onHash);
    // press and hold anywhere: you become the mass. A swipe still scrolls, a tap still taps.
    let wait, from = null, let_go = 0; const FREE = e => !e.target.closest?.('a,button,input,label,canvas:not(#space),dialog,#gate');
    const down = e => { if (e.button || !e.isPrimary || !FREE(e)) return; from = [e.clientX, e.clientY]; clearTimeout(wait); wait = setTimeout(() => { if (from) { engine.hold(...from); getSelection?.()?.removeAllRanges(); } }, 240); };
    const move = e => { if (!from) return; if (engine.g.on) return engine.drag(e.clientX, e.clientY); if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 9) { clearTimeout(wait); if (e.pointerType !== 'mouse') from = null; else engine.hold(e.clientX, e.clientY); } };
    const up = () => { clearTimeout(wait); from = null; if (engine.g.on) { engine.release(); let_go = performance.now(); } };
    const stop = e => { if (engine.g.on || ((e.type === 'selectstart' || e.type === 'contextmenu') && from) || (e.type === 'dragstart' && from)) e.preventDefault(); }, EV = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['blur', up], ['contextmenu', stop], ['selectstart', stop], ['dragstart', stop], ['touchmove', stop]];
    for (const [n, f2] of EV) addEventListener(n, f2, n === 'touchmove' ? { passive: false } : undefined);
    const tap = e => { if (performance.now() - let_go < 350 || e.target.closest('a,button,canvas:not(#space),dialog')) return; const i = engine.pick(e); if (i < 0) return; if (engine.S.fin > .5) engine.warpTo(i); else if (D.songs[i].preview) sound.toggle(i); else panels[i].querySelector('.links a').click(); };
    addEventListener('click', tap);
    const jumped = location.hash.length > 1 && go(true); engine.open(jumped);
    if (!jumped && !engine.calm) {
      const g = H.querySelectorAll('.wm g'), mid = 398, xs = GLYPHS.map(([, x]) => x);
      gsap.timeline({ delay: 2.6 }).fromTo(g, { opacity: 0, x: i => mid - 28 + (xs[i] - mid) * .55 }, { opacity: 1, x: i => xs[i], duration: 3.2, ease: 'expo.out', stagger: { each: .09, from: 'center' } })
        .fromTo(H.querySelectorAll('.wm text'), { opacity: 0 }, { opacity: 1, duration: 1 }, 1.6).fromTo('.tag', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 1.8, ease: 'power2.out' }, 1.5).fromTo('.cue', { opacity: 0 }, { opacity: 1, duration: 1.6 }, 2.8);
    }
    return () => { sound.listeners.delete(f); removeEventListener('hashchange', onHash); removeEventListener('click', tap); for (const [n, f2] of EV) removeEventListener(n, f2); };
  }, []);
  const go = i => e => { e.preventDefault(); dlg.current.close(); if (i >= 0 && i < D.songs.length) { try { history.replaceState(null, '', '#' + D.songs[i].id); } catch {} } i < 0 ? engine.warpTo(i) : engine.travel(i); };
  const shots = [...new Set([...D.songs.map(s => s.world), ...PASSING.slice(0, D.songs.length).map(p => p[0]), 'station', 'field'])].filter(k => SKIES[k]);
  const social = D.social.filter(s => s.url);
  return html`
    <header><a href="#" class="home" aria-label="GRAVITA, back to the beginning" onClick=${go(-1)}><${Wordmark} /></a>
      <nav><button type="button" onClick=${() => dlg.current.showModal()}>Music</button>
        <label class=${`vol${on ? ' in' : ''}`}><span>Volume</span><input id="volume" type="range" min="0" max="1" step="0.01" value=${sound.vol} tabIndex=${on ? 0 : -1} style=${{ '--v': sound.vol }} onInput=${e => sound.volume(+e.target.value)} onChange=${() => {}} /></label>
        <button type="button" class=${`snd${sound.trackUrl ? ' song' : ''}${sound.waiting ? ' wait' : ''}`} aria-pressed=${on} aria-label=${on ? 'Turn sound off' : 'Turn sound on'} onClick=${() => sound.press()}><i ref=${bars} aria-hidden="true"><b/><b/><b/><b/></i><span>${sound.waiting ? 'Tap for sound' : sound.trackUrl && sound.title ? (on ? (sound.cur >= 0 && !sound.held ? D.songs[sound.cur].title : sound.title) : 'Paused') : on ? 'Sound on' : 'Sound off'}</span></button></nav></header>
    <main>
      <section class="hero" ref=${hero}><h1><${Wordmark} tm=${true} /></h1><p class="tag">${D.tagline}</p><button type="button" class="cue" onClick=${() => engine.travel(0)}><span>Scroll to Explore</span><i/></button></section>
      ${D.songs.map((s, i) => html`<section key=${s.id} class=${`panel ${i % 2 ? 'l' : 'r'}`} style=${{ '--c': s.colors[2], visibility: 'hidden' }} aria-label=${s.title}>
        <${Title} text=${s.title} /><p class="rel">${s.release}</p>${s.date && html`<p class="line">${s.date}</p>`}
        ${SKIES[s.world] && html`<p class="place"><a href=${SKIES[s.world].url} target="_blank" rel="noopener"><b>${SKIES[s.world].name}</b>, ${s.world === 'earth' ? html`<${Now} />` : SKIES[s.world].far}</a>${s.world === 'earth' && engine.wx?.here && html`<span class="wx">${engine.wx.here.temp} and ${engine.wx.here.sky} in ${engine.wx.here.city}</span>`}<small>Image: ${SKIES[s.world].credit}</small></p>`}
        <${Player} i=${i} song=${s} sound=${sound} /><${Listen} url=${s.spotify} title=${s.title} plain=${!!s.preview}>${s.world === 'earth' && engine.feat.light && html`<button type="button" class="more" aria-pressed=${!!mine} onClick=${light}><span>${mine ? 'Your light is on' : 'Leave your light'}</span></button>`}${engine.feat.poster && html`<button type="button" class="more" onClick=${() => print(i)}><span>Save poster</span></button>`}<//>
        ${D.sampleNote && html`<p class="note">${D.sampleNote}</p>`}</section>`)}
      <section class="end" style=${{ visibility: 'hidden' }}><h2>Music unites.</h2><p>Choose a cover to travel back to its world</p><${Listen} url=${D.spotify} title=${D.artist} />
        <footer><span>© ${new Date().getFullYear()} ${D.artist}™</span>${social.map(s => html`<a key=${s.label} href=${s.url} target="_blank" rel="noopener">${s.label}</a>`)}<button type="button" onClick=${() => { dlg.current.showModal(); dlg.current.querySelector('.photos').scrollIntoView(); }}>Image credits</button><button type="button" onClick=${go(-1)}>Back to the beginning</button></footer></section>
    </main>
    <div class="iss" ref=${iss} style=${{ visibility: 'hidden' }}><h2>International Space Station</h2><p></p><p></p><small>Where it is right now. 3D model: NASA</small></div>
    <p class="hint" ref=${hint} style=${{ visibility: 'hidden' }}>Press and hold to send a pulse</p>
    <dialog ref=${pd} class="poster" aria-label="Poster" onClose=${closed} onClick=${e => e.target === e.currentTarget && pd.current.close()}><div>
      <button type="button" class="x" aria-label="Close" onClick=${() => pd.current.close()}><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
      ${shot?.url ? html`<img src=${shot.url} alt=${`Poster of ${D.songs[shot.i].title}`} /><p><a class="get" href=${shot.url} download=${shot.file.name}>Save</a>${navigator.canShare?.({ files: [shot.file] }) && html`<button type="button" class="get" onClick=${() => navigator.share({ files: [shot.file], title: 'GRAVITA' }).catch(() => {})}>Share</button>`}</p>${engine.mobile && html`<small>Or press and hold the picture to save it</small>`}` : html`<p>${shot?.bad ? 'The poster could not be made. Please try again.' : 'Making your poster'}</p>`}</div></dialog>
    <dialog ref=${dlg} aria-label="Music" onClick=${e => e.target === dlg.current && dlg.current.close()}><div>
      <button type="button" class="x" aria-label="Close" onClick=${() => dlg.current.close()}><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
      <ol>${D.songs.map((s, i) => html`<li key=${s.id}><a href=${'#' + s.id} style=${{ '--c': s.colors[1] }} onClick=${go(i)}><img src=${engine.phone ? s.cover.replace(/\.jpg$/, '-m.webp') : s.cover} alt="" loading="lazy" onError=${e => { if (!e.target.src.endsWith(s.cover)) e.target.src = s.cover; }} /><span>${s.title}</span><small>${s.release}</small></a></li>`)}</ol>
      <button type="button" class="hz" onClick=${go(D.songs.length)}>End of the journey</button>
      <section class="photos"><h3>Images</h3><p>The regions of space on this site are real images. The Webb images are used under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. All are cropped, color graded and given depth for this site. No endorsement by ESA, NASA, CSA or STScI is implied.</p>
        <ul>${shots.map(k => html`<li key=${k}><a href=${SKIES[k].url} target="_blank" rel="noopener">${SKIES[k].name}</a><span>${SKIES[k].credit}</span></li>`)}</ul></section></div></dialog>`;
}
// Shown only when the browser holds the sound back: one click opens the site and starts the music with it
export const gate = () => new Promise(ok => {
  const el = document.createElement('div'); el.id = 'gate'; document.body.append(el); const root = ReactDOM.createRoot(el); let gone = false;
  const enter = () => { if (gone) return; gone = true; removeEventListener('keydown', key); el.classList.add('out'); setTimeout(() => { root.unmount(); el.remove(); }, 900); ok(); };
  const key = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enter(); } }; addEventListener('keydown', key); el.addEventListener('click', enter);
  root.render(html`<${Wordmark} tm=${true} /><button type="button" aria-label="Enter GRAVITA with sound">Enter</button>`); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
});
export const mount = (el, props) => ReactDOM.createRoot(el).render(html`<${App} ...${props} />`);
