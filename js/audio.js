'use strict';
// =============================================================
// GURPY — audio.js : chiptune synth for sound effects & music
// Everything is generated live with the Web Audio API.
// =============================================================

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Music: 8th-note steps, 32 steps per pattern (4 bars). Patterns A and B alternate.
// prog = bass root per bar (MIDI), q = chord quality per bar.
const TRACKS = {
  title: { bpm: 100, lead: 'triangle', prog: [41, 45, 46, 48], q: ['M', 'm', 'M', 'M'],
    A: [77,0,81,0,84,0,81,0, 81,0,79,77,76,0,0,0, 74,0,77,0,82,0,81,79, 79,0,0,0,72,0,0,0],
    B: [72,0,76,0,79,0,84,0, 81,0,0,79,76,0,77,0, 79,0,0,0,82,0,81,0, 77,0,0,0,0,0,0,0], drums: 'soft' },
  f1: { bpm: 120, lead: 'square', prog: [48, 43, 45, 41], q: ['M', 'M', 'm', 'M'],
    A: [72,0,76,0,79,0,76,0, 74,0,71,0,74,0,79,0, 76,0,72,0,76,0,81,0, 77,0,76,0,74,0,0,0],
    B: [76,0,77,79,81,0,79,0, 79,0,77,74,71,0,74,0, 72,0,76,0,81,0,79,77, 77,0,0,0,72,0,0,0], drums: 'basic' },
  f2: { bpm: 132, lead: 'square', bell: true, prog: [43, 40, 48, 50], q: ['M', 'm', 'M', 'M'],
    A: [79,0,79,0,83,0,81,79, 76,0,0,0,74,0,76,78, 79,0,83,0,86,0,84,83, 81,0,0,0,0,0,0,0],
    B: [81,0,81,83,84,0,83,81, 79,0,76,0,78,0,79,81, 83,0,79,0,81,0,78,0, 79,0,0,0,91,0,0,0], drums: 'jingle' },
  f3: { bpm: 112, lead: 'square', swing: 0.18, prog: [45, 41, 40, 45], q: ['m', 'M', 'M', 'm'],
    A: [69,0,72,0,76,0,75,0, 77,0,76,0,72,0,0,0, 68,0,71,0,74,0,72,71, 69,0,0,0,64,0,0,0],
    B: [76,0,77,0,76,0,72,0, 72,0,69,0,65,0,69,0, 71,0,68,0,64,0,68,71, 69,0,0,0,0,0,0,0], drums: 'swing' },
  f4: { bpm: 100, lead: 'triangle', prog: [38, 46, 45, 38], q: ['m', 'M', 'M', 'm'],
    A: [62,0,0,65,0,0,69,0, 70,0,0,65,0,0,62,0, 61,0,0,64,0,0,67,0, 65,0,64,0,62,0,0,0],
    B: [74,0,72,0,70,0,69,0, 70,0,69,0,65,0,62,0, 64,0,65,0,67,0,69,0, 62,0,0,0,0,0,0,0], drums: 'dark' },
  f5: { bpm: 128, lead: 'square', prog: [40, 48, 47, 40], q: ['m', 'M', 'M', 'm'],
    A: [76,0,79,0,76,0,83,0, 84,0,79,0,76,0,79,0, 75,0,78,0,83,0,87,0, 88,0,0,0,83,0,0,0],
    B: [84,0,83,0,81,0,79,0, 79,0,76,0,72,0,76,0, 75,0,78,0,81,0,78,75, 76,0,0,0,0,0,0,0], drums: 'basic' },
  boss: { bpm: 160, lead: 'square', prog: [40, 48, 50, 47], q: ['m', 'M', 'M', 'M'],
    A: [76,79,83,79,76,79,83,88, 84,79,76,79,84,79,76,72, 74,78,81,78,74,78,81,86, 83,0,78,0,75,0,71,0],
    B: [88,0,86,0,83,0,79,0, 84,0,83,0,79,0,76,0, 86,0,83,0,81,0,78,0, 83,81,79,78,75,0,0,0], drums: 'drive' },
};

const Sound = {
  ctx: null, master: null, musicBus: null, sfxBus: null, noiseBuf: null,
  vol: { music: 0.45, sfx: 0.7 },
  track: null, trackName: null, step: 0, nextTime: 0, timer: null,

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.8;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp); comp.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain(); this.musicBus.connect(this.master);
      this.sfxBus = this.ctx.createGain(); this.sfxBus.connect(this.master);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.applyVolumes();
      if (this.wanted) this.playMusic(this.wanted, true);
    } catch (e) { this.ctx = null; }
  },

  applyVolumes() {
    if (!this.ctx) return;
    this.musicBus.gain.value = this.vol.music * 0.55;
    this.sfxBus.gain.value = this.vol.sfx;
  },

  tone(freq, dur, o = {}) {
    if (!this.ctx) return;
    const t = (o.at || this.ctx.currentTime) + (o.delay || 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * o.slide), t + dur);
    const v = o.vol == null ? 0.2 : o.vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o.dest || this.sfxBus);
    osc.start(t); osc.stop(t + dur + 0.02);
  },

  noise(dur, o = {}) {
    if (!this.ctx) return;
    const t = (o.at || this.ctx.currentTime) + (o.delay || 0);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = o.filter || 'highpass';
    f.frequency.value = o.freq || 1000;
    if (o.q) f.Q.value = o.q;
    const g = this.ctx.createGain();
    const v = o.vol == null ? 0.2 : o.vol;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.dest || this.sfxBus);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  },

  sfx(name) {
    if (!this.ctx) return;
    const s = this;
    switch (name) {
      case 'step': s.noise(0.04, { freq: 1800, vol: 0.05 }); break;
      case 'run': s.noise(0.05, { freq: 1200, vol: 0.08 }); break;
      case 'jump': s.tone(300, 0.18, { slide: 2.6, vol: 0.14 }); break;
      case 'land': s.noise(0.06, { freq: 500, filter: 'lowpass', vol: 0.15 }); break;
      case 'swing': s.noise(0.09, { freq: 2500, filter: 'bandpass', q: 1.5, vol: 0.18 }); break;
      case 'hit': s.tone(180, 0.1, { slide: 0.4, vol: 0.25 }); s.noise(0.06, { freq: 900, vol: 0.12 }); break;
      case 'hurt': s.tone(420, 0.25, { slide: 0.3, vol: 0.22, type: 'sawtooth' }); break;
      case 'coin': s.tone(988, 0.07, { vol: 0.13 }); s.tone(1319, 0.18, { vol: 0.13, delay: 0.07 }); break;
      case 'pickup': s.tone(660, 0.06, { vol: 0.12 }); s.tone(880, 0.1, { vol: 0.12, delay: 0.05 }); break;
      case 'dig': s.noise(0.12, { freq: 400, filter: 'lowpass', vol: 0.3 }); s.tone(110, 0.08, { vol: 0.12, type: 'triangle' }); break;
      case 'found': [784, 988, 1175].forEach((f, i) => s.tone(f, 0.1, { vol: 0.12, delay: i * 0.06 })); break;
      case 'locker': s.tone(200, 0.08, { vol: 0.15, type: 'square' }); s.noise(0.15, { freq: 3000, filter: 'bandpass', q: 4, vol: 0.12, delay: 0.03 }); break;
      case 'door': s.tone(140, 0.15, { slide: 1.4, vol: 0.14, type: 'triangle' }); s.noise(0.12, { freq: 600, filter: 'lowpass', vol: 0.15, delay: 0.1 }); break;
      case 'craft': [523, 659, 784, 1047].forEach((f, i) => s.tone(f, 0.12, { vol: 0.12, delay: i * 0.07 })); s.noise(0.08, { freq: 2000, vol: 0.08 }); break;
      case 'eat': [0, 0.12, 0.24].forEach((d) => s.noise(0.06, { freq: 1500, filter: 'bandpass', q: 2, vol: 0.18, delay: d })); s.tone(660, 0.15, { vol: 0.1, delay: 0.36, slide: 1.5 }); break;
      case 'detect': s.tone(880, 0.06, { vol: 0.14 }); s.tone(1175, 0.12, { vol: 0.14, delay: 0.06 }); break;
      case 'enemyDie': s.tone(600, 0.25, { slide: 0.2, vol: 0.16 }); s.noise(0.2, { freq: 800, vol: 0.1 }); break;
      case 'bossRoar': s.tone(90, 0.9, { slide: 0.6, vol: 0.3, type: 'sawtooth' }); s.noise(0.8, { freq: 300, filter: 'lowpass', vol: 0.25 }); break;
      case 'bossTele': s.tone(500, 0.3, { slide: 1.6, vol: 0.12, type: 'triangle' }); break;
      case 'bossSwipe': s.noise(0.25, { freq: 1200, filter: 'bandpass', q: 0.8, vol: 0.35 }); s.tone(160, 0.2, { slide: 0.5, vol: 0.18, type: 'sawtooth' }); break;
      case 'slam': s.tone(70, 0.4, { slide: 0.5, vol: 0.4, type: 'sine' }); s.noise(0.35, { freq: 250, filter: 'lowpass', vol: 0.35 }); break;
      case 'death': [523, 494, 466, 440, 415, 392].forEach((f, i) => s.tone(f, 0.18, { vol: 0.16, delay: i * 0.14, type: 'square' })); break;
      case 'chomp': s.noise(0.15, { freq: 500, filter: 'lowpass', vol: 0.35 }); s.tone(120, 0.15, { slide: 0.5, vol: 0.2, delay: 0.02 }); break;
      case 'victory': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => s.tone(f, 0.22, { vol: 0.15, delay: i * 0.13 })); break;
      case 'levelup': [523, 659, 784, 1047].forEach((f, i) => s.tone(f, 0.12, { vol: 0.14, delay: i * 0.06, type: 'triangle' })); break;
      case 'unlock': s.tone(1200, 0.06, { vol: 0.15 }); s.tone(1600, 0.2, { vol: 0.15, delay: 0.08 }); s.tone(400, 0.25, { vol: 0.1, delay: 0.1, type: 'triangle', slide: 2 }); break;
      case 'buy': s.tone(784, 0.08, { vol: 0.13 }); s.tone(1047, 0.08, { vol: 0.13, delay: 0.08 }); s.tone(1568, 0.16, { vol: 0.13, delay: 0.16 }); break;
      case 'error': s.tone(160, 0.18, { vol: 0.15, type: 'square' }); break;
      case 'select': s.tone(1046, 0.03, { vol: 0.06 }); break;
      case 'rest': [392, 330, 262].forEach((f, i) => s.tone(f, 0.35, { vol: 0.1, delay: i * 0.25, type: 'triangle' })); break;
      case 'growl': s.tone(95, 0.35, { slide: 0.7, vol: 0.18, type: 'sawtooth' }); s.tone(80, 0.3, { slide: 1.3, vol: 0.14, type: 'triangle', delay: 0.3 }); break;
      case 'click': s.tone(700, 0.04, { vol: 0.08 }); break;
    }
  },

  // ---------------- Music sequencer ----------------
  playMusic(name, force) {
    this.wanted = name;
    if (!this.ctx) return;
    if (!force && this.trackName === name) return;
    this.trackName = name;
    this.track = TRACKS[name];
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    if (!this.timer) this.timer = setInterval(() => this.schedule(), 30);
  },
  stopMusic() { this.wanted = null; this.trackName = null; this.track = null; },

  schedule() {
    if (!this.ctx || !this.track) return;
    const tr = this.track;
    const stepDur = 60 / tr.bpm / 2;
    while (this.nextTime < this.ctx.currentTime + 0.15) {
      let t = this.nextTime;
      if (tr.swing && this.step % 2 === 1) t += stepDur * tr.swing;
      this.playStep(tr, this.step, t, stepDur);
      this.nextTime += stepDur;
      this.step++;
    }
  },

  playStep(tr, step, t, sd) {
    const dest = this.musicBus;
    const pat = Math.floor(step / 32) % 2 === 0 ? tr.A : tr.B;
    const i = step % 32;
    const bar = Math.floor(i / 8);
    const root = tr.prog[bar];
    const third = tr.q[bar] === 'm' ? 3 : 4;
    // lead
    const n = pat[i];
    if (n) {
      let len = 1;
      while (len < 3 && i + len < 32 && !pat[i + len]) len++;
      this.tone(mtof(n), sd * len * 0.92, { at: t, type: tr.lead, vol: 0.11, dest });
      if (tr.bell) this.tone(mtof(n + 12), sd * 0.9, { at: t, type: 'sine', vol: 0.05, dest });
    }
    // bass (octave bounce)
    if (i % 2 === 0) this.tone(mtof(root + (i % 4 === 0 ? 0 : 12)), sd * 1.6, { at: t, type: 'triangle', vol: 0.2, dest });
    // arpeggio
    const arp = [0, third, 7, 12][i % 4];
    this.tone(mtof(root + 24 + arp), sd * 0.5, { at: t, type: 'square', vol: 0.025, dest });
    // drums
    const d = tr.drums;
    const kick = () => this.tone(150, 0.12, { at: t, type: 'sine', slide: 0.3, vol: 0.35, dest });
    const snare = () => this.noise(0.12, { at: t, freq: 1800, filter: 'bandpass', q: 0.7, vol: 0.18, dest });
    const hat = (v = 0.05) => this.noise(0.03, { at: t, freq: 7000, vol: v, dest });
    if (d === 'soft') { if (i % 8 === 0) kick(); if (i % 2 === 1) hat(0.03); }
    else if (d === 'basic') { if (i % 4 === 0) kick(); if (i % 8 === 4) snare(); hat(i % 2 ? 0.03 : 0.05); }
    else if (d === 'jingle') { if (i % 4 === 0) kick(); if (i % 8 === 4) snare(); hat(0.06); if (i % 2 === 1) this.noise(0.06, { at: t, freq: 9000, vol: 0.05, dest }); }
    else if (d === 'swing') { if (i % 8 === 0 || i % 8 === 5) kick(); if (i % 8 === 4) snare(); if (i % 2 === 0) hat(0.04); }
    else if (d === 'dark') { if (i % 8 === 0) kick(); if (i % 16 === 12) snare(); if (i % 4 === 2) hat(0.03); }
    else if (d === 'drive') { if (i % 2 === 0) kick(); if (i % 4 === 2) snare(); hat(0.05); }
  },
};
