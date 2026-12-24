// Sound: every world has its own ambient tone, and a preview if one is set in
// catalog.js. A soundtrack, if set, plays across the whole journey instead of
// the tones, and opens up as you slow down. A low wind rises with travel speed. Nothing plays until asked.
export class Sound {
  constructor(songs, soundtrack) {
    const st = soundtrack || {}; this.trackUrl = st.src || ''; this.title = st.title || ''; this.vol = st.volume ?? .8; this.waiting = false;
    // fetch the whole song while the page loads, so it starts at once and loops cleanly on every browser
    if (this.trackUrl) this.ready = fetch(this.trackUrl).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => (this.blob = URL.createObjectURL(b))).catch(() => null);
    try { const v = parseFloat(localStorage.getItem('gravita-volume')); if (v >= 0 && v <= 1) this.vol = v; } catch {}
    this.songs = songs.map(s => ({ url: s.preview, chord: s.chord || [98, 146.8, 220, 293.7], buf: null, peaks: null, loading: null, src: null, gain: null, lp: null, at: 0, started: 0, paused: false }));
    this.on = false; this.level = 0; this.listeners = new Set();
  }
  emit() { this.listeners.forEach(f => f()); }
  init() {
    if (this.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext, c = this.ctx = new C();
    this.master = c.createGain(); this.master.gain.value = 0;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14;
    this.an = c.createAnalyser(); this.an.fftSize = 512; this.an.maxDecibels = -6; this.an.smoothingTimeConstant = .45; this.bins = new Uint8Array(256);
    this.music = c.createGain(); this.music.connect(this.an); this.an.connect(this.master);
    this.master.connect(comp); comp.connect(c.destination);
    if (this.trackUrl) {
      this.track = new Audio(this.blob || this.trackUrl); this.track.loop = true; this.track.preload = 'auto'; this.track.addEventListener('error', async () => { const b = await this.ready; if (b && this.track.src !== b) { this.track.src = b; if (this.on) this.track.play().catch(() => {}); } else { this.trackUrl = ''; this.emit(); } });
      this.trackF = c.createBiquadFilter(); this.trackF.type = 'lowpass'; this.trackF.frequency.value = 18000; this.trackG = c.createGain(); this.trackG.gain.value = .9;
      c.createMediaElementSource(this.track).connect(this.trackF).connect(this.trackG).connect(this.music);
    }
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
    const rev = c.createConvolver(); rev.buffer = ir; const wet = c.createGain(); wet.gain.value = .9; rev.connect(wet).connect(this.music);
    this.pads = this.songs.map(t => {
      const g = c.createGain(), lp = c.createBiquadFilter(), dry = c.createGain(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 500; dry.gain.value = .35; lp.connect(g); g.connect(rev); g.connect(dry).connect(this.music);
      t.chord.forEach((f, k) => { for (const d of [-4, 5]) { const o = c.createOscillator(), a = c.createGain(), m = c.createOscillator(), mg = c.createGain(); o.type = k ? 'triangle' : 'sawtooth'; o.frequency.value = f; o.detune.value = d; a.gain.value = k ? .05 : .035; m.frequency.value = .05 + k * .023 + (d > 0 ? .017 : 0); mg.gain.value = .032; m.connect(mg).connect(a.gain); o.connect(a).connect(lp); o.start(); m.start(); } });
      return { g, lp };
    });
    for (const f of [41.2, 61.9]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = .035; o.connect(g).connect(this.master); o.start(); }
  }
  async load(i) {
    const t = this.songs[i]; if (!t || !t.url || t.buf) return;
    if (!t.loading) t.loading = (async () => {
      const data = await (await fetch(t.url)).arrayBuffer();
      const dec = this.ctx || new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100);
      t.buf = await new Promise((ok, no) => dec.decodeAudioData(data, ok, no));
      const ch = t.buf.getChannelData(0), N = 72, w = Math.floor(ch.length / N); t.peaks = [];
      for (let k = 0; k < N; k++) { let m = 0; for (let j = 0; j < w; j += 24) m += ch[k * w + j] ** 2; t.peaks.push(Math.sqrt(m / (w / 24))); }
      const mx = Math.max(...t.peaks) || 1; t.peaks = t.peaks.map(v => v / mx); this.emit();
    })().catch(() => { t.loading = null; t.failed = true; this.emit(); });
    return t.loading;
  }
  setOn(v) {
    this.init(); this.on = v; if (v) this.ctx.resume(); if (this.track) { if (v) this.track.play().catch(() => {}); else setTimeout(() => { if (!this.on) this.track.pause(); }, 500); }
    // a slow swell in, a quick clean fade out
    const n = this.ctx.currentTime, g = this.master.gain; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(n); else g.cancelScheduledValues(n);
    g.setTargetAtTime(v ? this.vol : 0, n, v ? (this.track && !this.heard ? 1.7 : .45) : .14); if (v) this.heard = true; this.emit();
  }
  volume(x) { this.vol = x; try { localStorage.setItem('gravita-volume', x); } catch {} if (this.on) { const n = this.ctx.currentTime, g = this.master.gain; g.cancelScheduledValues(n); g.setTargetAtTime(x, n, .05); } this.emit(); }
  // the visitor's own choice is remembered for next time
  press() { this.setOn(!this.on); this.waiting = false; try { localStorage.setItem('gravita-sound', this.on ? 'on' : 'off'); } catch {} this.emit(); }
  // Start on arrival. Most browsers refuse until the visitor touches the page,
  // so if that happens the first tap, click or key starts it instead.
  async auto() {
    if (!this.trackUrl) return; try { if (localStorage.getItem('gravita-sound') === 'off') return; } catch {}
    const EV = ['pointerup', 'touchend', 'click', 'keydown'], off = () => EV.forEach(n => removeEventListener(n, go, true));
    const attempt = async () => {
      this.init(); try { await Promise.race([Promise.all([this.track.play(), this.ctx.resume()]), new Promise((_, no) => setTimeout(no, 700))]); } catch {}
      if (this.ctx.state === 'running' && !this.track.paused) { off(); this.waiting = false; if (!this.on) this.setOn(true); return true; }
      this.track.pause(); return false;
    };
    const go = e => { if (e.target.closest?.('.snd,.vol')) { off(); this.waiting = false; return; } attempt(); };
    if (!(await attempt()) && !this.on) { this.waiting = true; EV.forEach(n => addEventListener(n, go, true)); this.emit(); }
  }
  // quiet while the tab is hidden, and while someone is off listening on Spotify
  rest(v) { if (!this.ctx || !this.on) return; if (v) { this.track?.pause(); this.ctx.suspend(); } else { this.ctx.resume(); this.track?.play().catch(() => {}); } }
  playing(i) { return this.on && !this.songs[i].paused; }
  toggle(i) { const t = this.songs[i]; if (!this.on) { t.paused = false; this.setOn(true); } else { if (!t.paused) this.stop(i); t.paused = !t.paused; } this.emit(); }
  start(i) {
    const t = this.songs[i], c = this.ctx; if (!t.buf || t.src) return;
    t.src = c.createBufferSource(); t.src.buffer = t.buf; t.src.loop = true;
    t.gain = c.createGain(); t.gain.gain.value = 0; t.lp = c.createBiquadFilter(); t.lp.type = 'lowpass'; t.lp.frequency.value = 300;
    t.src.connect(t.lp).connect(t.gain).connect(this.music); t.src.start(0, t.at % t.buf.duration); t.started = c.currentTime - t.at;
  }
  stop(i) {
    const t = this.songs[i]; if (!t.src) return; t.at = this.pos(i); const { src, gain } = t, n = this.ctx.currentTime;
    gain.gain.cancelScheduledValues(n); gain.gain.setTargetAtTime(0, n, .06); src.stop(n + .4); t.src = null;
  }
  pos(i) { const t = this.songs[i]; return t.buf ? (t.src ? (this.ctx.currentTime - t.started) : t.at) % t.buf.duration : 0; }
  seek(i, f) { const t = this.songs[i]; if (!t.buf) return; const was = !!t.src; if (was) this.stop(i); t.at = f * t.buf.duration; if (was) this.start(i); this.emit(); }
  // near: 0..1 per song, speed: 0..1
  update(near, speed) {
    near.forEach((n, i) => { if (n > .001) this.load(i); });
    if (!this.ctx) { this.level *= .9; return; }
    const now = this.ctx.currentTime;
    near.forEach((n, i) => {
      const t = this.songs[i];
      if (this.on && !t.paused && n > .01) { this.start(i); if (t.src) { t.gain.gain.setTargetAtTime(n * n, now, .12); t.lp.frequency.setTargetAtTime(260 + 19000 * n ** 3, now, .1); } }
      else if (t.src) this.stop(i);
    });
    if (this.track) { const own = Math.max(0, ...near.map((n, i) => this.songs[i].src ? n : 0)); this.trackG.gain.setTargetAtTime(1 - own, now, .4); this.trackF.frequency.setTargetAtTime(18000 * Math.pow(.09, speed), now, .18); }
    this.pads.forEach((p, i) => { const n = this.songs[i].url || this.trackUrl ? 0 : near[i]; p.g.gain.setTargetAtTime(n * .8, now, .7); p.lp.frequency.setTargetAtTime(320 + 900 * n + speed * 1200, now, .4); });
    this.windF.frequency.setTargetAtTime(80 + speed * 1500, now, .15); this.windG.gain.setTargetAtTime(.10 + speed * .5, now, .15);
    this.an.getByteFrequencyData(this.bins); let s = 0; for (let k = 1; k < 5; k++) s += this.bins[k];
    const raw = Math.pow(s / 4 / 255, 3.2); this.avg = (this.avg || 0) + (raw - (this.avg || 0)) * .03;  // follow the hits, not the overall loudness
    const v = !this.on ? 0 : this.songs.some(t => t.src) || (this.track && this.trackUrl) ? Math.min(1, raw * .3 + Math.max(0, raw - this.avg) * 2.4) : .10 + .10 * Math.sin(now * .9); this.level += (v - this.level) * (v > this.level ? .5 : .12);
  }
}
