import { PEAKS } from './peaks.js';
// Sound: every world has its own ambient tone, and its song if one is set in
// catalog.js. A soundtrack, if set, plays across the whole journey instead of
// the tones, and opens up as you slow down. A low wind rises with travel speed. Nothing plays until asked.
export class Sound {
  constructor(songs, soundtrack) {
    const st = soundtrack || {}; this.trackUrl = st.src || ''; this.title = st.title || ''; this.vol = st.volume ?? .8; this.waiting = false;
    // fetch the whole song while the page loads, so it starts at once and loops cleanly on every browser
    if (this.trackUrl) this.ready = fetch(this.trackUrl).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => (this.blob = URL.createObjectURL(b))).catch(() => null);
    try { const v = parseFloat(localStorage.getItem('gravita-volume')); if (v >= .05 && v <= 1) this.vol = v; } catch {}
    this.bedSong = st.song || ''; this.bedFrom = st.from || 0; this.sink = 0; this.songs = songs.map(s => ({ id: s.id, url: s.preview, title: s.title, album: s.release, cover: s.cover, chord: s.chord || [98, 146.8, 220, 293.7], dur: PEAKS[s.id]?.[0] || 0, peaks: PEAKS[s.id]?.[1] || null, at: 0 })); this.cur = -1; this.held = false;
    this.on = false; this.level = 0; this.listeners = new Set();
  }
  emit() { this.listeners.forEach(f => f()); }
  init() {
    if (this.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext, c = this.ctx = new C();
    this.master = c.createGain(); this.master.gain.value = 0;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14;
    this.an = c.createAnalyser(); this.an.fftSize = 512; this.an.maxDecibels = -6; this.an.smoothingTimeConstant = .45; this.bins = new Uint8Array(256);
    this.music = c.createGain(); this.sinkF = c.createBiquadFilter(); this.sinkF.type = 'lowpass'; this.sinkF.frequency.value = 20000; this.music.connect(this.sinkF).connect(this.an); this.an.connect(this.master);
    this.master.connect(comp); comp.connect(c.destination);
    if (this.trackUrl) {
      this.track = new Audio(this.blob || this.trackUrl); this.track.loop = true; this.track.preload = 'auto'; this.track.addEventListener('error', async () => { const b = await this.ready; if (b && this.track.src !== b) { this.track.src = b; if (this.on) this.track.play().catch(() => {}); } else { this.trackUrl = ''; this.emit(); } });
      this.trackF = c.createBiquadFilter(); this.trackF.type = 'lowpass'; this.trackF.frequency.value = 18000; this.trackG = c.createGain(); this.trackG.gain.value = .9;
      c.createMediaElementSource(this.track).connect(this.trackF).connect(this.trackG).connect(this.music);
    }
    const e = this.song = new Audio(); e.preload = 'auto'; this.songG = c.createGain(); this.songG.gain.value = 0; c.createMediaElementSource(e).connect(this.songG).connect(this.music);
    e.addEventListener('ended', () => this.over()); e.addEventListener('error', () => { if (e.src && this.cur >= 0) this.over(true); }); for (const k of ['playing', 'waiting']) e.addEventListener(k, () => { this.slow = k === 'waiting'; this.emit(); });
    // travel drone: filtered noise plus two low sines
    const n = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = n.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.2; }
    for (let i = 0, k = 8000; i < k; i++) d[d.length - k + i] = d[d.length - k + i] * (1 - i / k) + d[i] * (i / k) * .5;
    const s = c.createBufferSource(); s.buffer = n; s.loop = true;
    this.windF = c.createBiquadFilter(); this.windF.type = 'lowpass'; this.windF.frequency.value = 90;
    this.windG = c.createGain(); this.windG.gain.value = .12; s.connect(this.windF).connect(this.windG).connect(this.master); s.start();
    // one pad voice per world, in a long generated reverb
    const len = c.sampleRate * 5, ir = c.createBuffer(2, len, c.sampleRate);
    for (const ch of [0, 1]) { const q = ir.getChannelData(ch); let l = 0; for (let i = 0; i < len; i++) { l += ((Math.random() * 2 - 1) - l) * .35; q[i] = l * Math.exp(-i / c.sampleRate * 1.3); } }
    const rev = c.createConvolver(); rev.buffer = ir; const wet = c.createGain(); wet.gain.value = .9; rev.connect(wet).connect(this.music); this.ir = ir;
    this.pads = this.songs.map(t => {
      const g = c.createGain(), lp = c.createBiquadFilter(), dry = c.createGain(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 500; dry.gain.value = .35; lp.connect(g); g.connect(rev); g.connect(dry).connect(this.music);
      t.chord.forEach((f, k) => { for (const d of [-4, 5]) { const o = c.createOscillator(), a = c.createGain(), m = c.createOscillator(), mg = c.createGain(); o.type = k ? 'triangle' : 'sawtooth'; o.frequency.value = f; o.detune.value = d; a.gain.value = k ? .05 : .035; m.frequency.value = .05 + k * .023 + (d > 0 ? .017 : 0); mg.gain.value = .032; m.connect(mg).connect(a.gain); o.connect(a).connect(lp); o.start(); m.start(); } });
      return { g, lp };
    });
    for (const f of [41.2, 61.9]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = .035; o.connect(g).connect(this.master); o.start(); }
  }
  setOn(v) {
    this.init(); if (v) { this.waiting = false; try { navigator.audioSession.type = 'playback'; } catch {} }  // iPhone: play like a music app, also with the ring switch on silent
    this.on = v; if (v) this.ctx.resume(); if (this.track || this.song) { if (v) (this.busy() ? this.song : this.track)?.play().catch(() => {}); else setTimeout(() => { if (!this.on) { this.track?.pause(); this.song?.pause(); } }, 500); }
    // a slow swell in, a quick clean fade out
    const n = this.ctx.currentTime, g = this.master.gain; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(n); else g.cancelScheduledValues(n);
    g.setTargetAtTime(v ? this.vol : 0, n, v ? .45 : .14); if (v) this.heard = true; this.emit();
  }
  volume(x) { this.vol = x; try { localStorage.setItem('gravita-volume', x); } catch {} if (this.on) { const n = this.ctx.currentTime, g = this.master.gain; g.cancelScheduledValues(n); g.setTargetAtTime(x, n, .05); } this.emit(); }
  // pausing lasts for this visit only
  press() { this.setOn(!this.on); this.waiting = false; this.emit(); }
  // Start on arrival. Most browsers refuse until the visitor touches the page,
  // so if that happens the first tap, click or key starts it instead.
  async auto() {
    if (!this.trackUrl) return false; try { localStorage.removeItem('gravita-sound'); } catch {}  // every visit starts with music, even if it was paused last time
    const EV = ['pointerup', 'touchend', 'click', 'keydown'], off = () => EV.forEach(n => removeEventListener(n, go, true));
    // no time limit and no cancelling: on a slow connection the song may need a while, and one tap arrives here as several events
    const check = () => { if (this.on || this.track.paused || this.ctx.state !== 'running') return; off(); this.waiting = false; if (this.track.currentTime > .3) this.track.currentTime = 0; this.setOn(true); };  // some browsers run the song silently before sound is allowed: begin again at the first audible moment
    const start = () => { this.init(); this.ctx.onstatechange = check; this.ctx.resume().then(check, () => {}); return this.track.play().then(() => { check(); return true; }, e => e.name !== 'NotAllowedError'); };
    const go = e => { if (this.on || e.target.closest?.('.snd,.vol')) { off(); this.waiting = false; return; } start(); };
    EV.forEach(n => addEventListener(n, go, true)); const first = start();
    setTimeout(() => { if (!this.on && !this.busy()) { this.waiting = true; this.emit(); } }, 700);
    // tells the page whether the browser is holding the sound back
    const wait = ms => new Promise(r => setTimeout(r, ms)), ok = await Promise.race([first, wait(500).then(() => true)]); if (ok && this.ctx.state !== 'running') await wait(150);
    return !ok || this.ctx.state !== 'running';
  }
  // quiet while the tab is hidden, unless a song was chosen: that keeps playing
  rest(v) {
    if (!this.ctx || !this.on) return; if (v && this.busy()) return;
    if (v) { this.track?.pause(); this.ctx.suspend(); } else { this.ctx.resume(); if (!this.busy()) this.track?.play().catch(() => {}); }
  }
  // One streaming player for all songs: a song downloads only once someone presses play
  busy() { return this.cur >= 0 && !this.held; }
  playing(i) { return this.on && this.cur === i && !this.held; }
  toggle(i) {
    const t = this.songs[i]; if (!t?.url) return; this.init(); const e = this.song;
    if (this.playing(i)) { this.held = true; t.at = e.currentTime; this.songG.gain.setTargetAtTime(0, this.ctx.currentTime, .05); setTimeout(() => { if (this.held) e.pause(); }, 260); this.bed(true); return this.emit(); }
    if (this.cur !== i) { if (this.cur >= 0) this.songs[this.cur].at = e.currentTime; this.cur = i; t.failed = false; e.src = t.url; if (t.at > 0) this.jump(t.at); }
    this.held = false; this.ctx.resume(); e.play().catch(err => { if (err.name === 'NotAllowedError') { this.held = true; this.emit(); } });
    this.songG.gain.cancelScheduledValues(0); this.songG.gain.setTargetAtTime(1, this.ctx.currentTime, .05);
    this.waiting = false; if (!this.on) this.setOn(true); this.bed(false);
    if ('mediaSession' in navigator) try { const m = navigator.mediaSession; m.metadata = new MediaMetadata({ title: t.title, artist: 'GRAVITA', album: t.album, artwork: [{ src: new URL(t.cover, location.href).href, sizes: '1984x1984', type: 'image/jpeg' }] }); m.setActionHandler('play', () => { if (!this.playing(i)) this.toggle(i); }); m.setActionHandler('pause', () => { if (this.playing(i)) this.toggle(i); }); } catch {}
    this.emit();
  }
  // the site's own music: fades away under a chosen song and comes back after it
  bed(v) {
    if (!this.track) return; const g = this.trackG.gain, n = this.ctx.currentTime; clearTimeout(this.bedT); g.cancelScheduledValues(n); g.setTargetAtTime(v ? .9 : 0, n, v ? .9 : .25);
    if (v) { if (this.on && !document.hidden) this.track.play().catch(() => {}); } else this.bedT = setTimeout(() => { if (this.busy()) this.track.pause(); }, 1600);
  }
  over(bad) { const t = this.songs[this.cur]; if (!t) return; t.at = 0; if (bad) t.failed = true; this.cur = -1; this.held = false; this.bed(true); if (document.hidden) this.rest(true); this.emit(); }
  length(i) { const t = this.songs[i]; return t.dur || (this.cur === i && this.song?.duration) || 0; }
  pos(i) { return this.cur === i && this.song ? (this.wish ?? this.song.currentTime) : this.songs[i].at; }
  // some hosts cannot jump into the middle of a file: then take the whole song once
  async jump(x) {
    const e = this.song, i = this.cur, t = this.songs[i]; this.wish = x; const done = () => { if (this.cur === i) this.wish = undefined; };
    if (e.readyState < 1) await new Promise(ok => e.addEventListener('loadedmetadata', ok, { once: true })); if (this.cur !== i) return;
    const can = () => { for (let k = 0; k < e.seekable.length; k++) if (x >= e.seekable.start(k) - .1 && x <= e.seekable.end(k) + .1) return true; };
    if (can()) { e.currentTime = x; await new Promise(ok => { e.addEventListener('seeked', ok, { once: true }); setTimeout(ok, 2500); }); if (this.cur !== i || Math.abs(e.currentTime - x) < 4) return done(); }
    try { const u = t.blob ||= URL.createObjectURL(await (await fetch(t.url)).blob()); if (this.cur !== i) return; e.src = u; await new Promise(ok => e.addEventListener('loadedmetadata', ok, { once: true })); e.currentTime = x; if (!this.held) await e.play(); } catch {} done();
  }
  seek(i, f) { const x = f * this.length(i); if (this.cur === i) this.jump(x); else this.songs[i].at = x; this.emit(); }
  // what is sounding right now: which song, and the second it is at
  now() {
    if (!this.on || !this.ctx) return null; if (this.busy()) return { id: this.songs[this.cur].id, t: this.wish ?? this.song.currentTime, w: 1 };
    return this.track && !this.track.paused && this.bedSong ? { id: this.bedSong, t: this.track.currentTime + this.bedFrom, w: .75 } : null;
  }
  // gravity on the music: k 0..1 slows it down and pulls it under, like a record held by hand
  weigh(k) {
    if (!this.ctx) return; const n = this.ctx.currentTime, r = Math.round((1 - .58 * k) * 50) / 50; this.sinkF.frequency.setTargetAtTime(20000 * Math.pow(.022, k), n, .05);
    // under the music: a deep hum that grows, and a long echo as if from the bottom of a well
    if (!this.hum && k > 0) { const c = this.ctx, h = this.hum = c.createGain(), lp = c.createBiquadFilter(); h.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 160; lp.connect(h).connect(this.master); for (const [f, a] of [[36.7, .5], [55.2, .28], [73.6, .12]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; g.gain.value = a; o.connect(g).connect(lp); o.start(); }
      const v = c.createConvolver(); v.buffer = this.ir; this.well = c.createGain(); this.well.gain.value = 0; this.sinkF.connect(this.well).connect(v).connect(this.master); }
    if (this.hum) { this.hum.gain.setTargetAtTime(.26 * k * k, n, k ? .12 : .25); this.well.gain.setTargetAtTime(1.1 * k, n, .1); }
    if (r !== this.rate) { this.rate = r; for (const e of [this.track, this.song]) if (e) { e.preservesPitch = e.webkitPreservesPitch = false; try { e.playbackRate = r; e.defaultPlaybackRate = r; } catch {} } }
  }
  // the release: one deep falling tone
  drop(k) {
    if (!this.ctx || !this.on || k < .25) return; const c = this.ctx, n = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(110, n); o.frequency.exponentialRampToValueAtTime(34, n + .7);
    g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(.5 * k, n + .03); g.gain.exponentialRampToValueAtTime(.0001, n + 1.3); o.connect(g).connect(this.master); o.start(n); o.stop(n + 1.4);
  }
  // near: 0..1 per song, speed: 0..1
  update(near, speed) {
    if (!this.ctx) { this.level *= .9; return; }
    const now = this.ctx.currentTime;
    if (this.track) { this.trackF.frequency.setTargetAtTime(18000 * Math.pow(.09, speed), now, .18); }
    this.pads.forEach((p, i) => { const n = this.busy() || this.trackUrl ? 0 : near[i]; p.g.gain.setTargetAtTime(n * .8, now, .7); p.lp.frequency.setTargetAtTime(320 + 900 * n + speed * 1200, now, .4); });
    this.windF.frequency.setTargetAtTime(80 + speed * 1500, now, .15); this.windG.gain.setTargetAtTime((.10 + speed * .5) * (this.busy() ? .25 : 1), now, .15);  // leave a chosen song clean
    this.an.getByteFrequencyData(this.bins); let s = 0; for (let k = 1; k < 5; k++) s += this.bins[k];
    const raw = Math.pow(s / 4 / 255, 3.2); this.avg = (this.avg || 0) + (raw - (this.avg || 0)) * .03;  // follow the hits, not the overall loudness
    const v = !this.on ? 0 : this.busy() || (this.track && this.trackUrl) ? Math.min(1, raw * .3 + Math.max(0, raw - this.avg) * 2.4) : .10 + .10 * Math.sin(now * .9); this.level += (v - this.level) * (v > this.level ? .5 : .12);
  }
}
