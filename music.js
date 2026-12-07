/* ==========================================================================
   MUSIK LATAR: ambient uplifting (instrumental)
   --------------------------------------------------------------------------
   Musik dibuat langsung di browser dengan Web Audio API, jadi:
   - bebas hak cipta (komposisi dan suara dibuat dari nol oleh kode ini)
   - tidak ada file audio yang perlu diunduh
   - tidak pernah terdengar sama persis dua kali (melodi bell dibuat acak)

   Gaya   : cinematic-ambient, tempo 90 BPM, kunci D mayor
   Akor   : D - A - Bm - G | D - A - G - A  (siklus 8 bar, sekitar 21 detik)
   Lapisan: pad hangat, bass lembut, arpeggio pluck, bell, denyut halus.
            Lapisan masuk bertahap sehingga terasa "naik" (build-up) di awal.

   Ingin memakai lagu sendiri? Taruh file di assets/audio/ lalu isi
   MUSIC_FILE di script.js, contoh: "assets/audio/background.mp3".
   Jika file gagal dimuat, musik generatif ini dipakai sebagai cadangan.
   ========================================================================== */
(function (global) {
  "use strict";

  var BPM = 90;
  var BEAT = 60 / BPM;
  var STEP = BEAT / 2; // satu langkah = not 1/8
  var BAR_STEPS = 8;

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function rand(a, b) { return a + Math.random() * (b - a); }

  var CH = {
    D:  { bass: 50, arp: 74, minor: false, pad: [62, 66, 69] },
    A:  { bass: 45, arp: 69, minor: false, pad: [61, 64, 69] },
    Bm: { bass: 47, arp: 71, minor: true,  pad: [62, 66, 71] },
    G:  { bass: 43, arp: 67, minor: false, pad: [62, 67, 71] }
  };
  var PROGRESSION = ["D", "A", "Bm", "G", "D", "A", "G", "A"].map(function (k) { return CH[k]; });

  var ARP_MAJOR = [0, 4, 7, 12, 16, 19];
  var ARP_MINOR = [0, 3, 7, 12, 15, 19];
  var ARP_PATTERNS = [
    [0, 1, 2, 3, 2, 1, 2, 4],
    [0, 2, 1, 3, 2, 4, 3, 2],
    [0, 1, 2, 3, 4, 3, 2, 1]
  ];
  var PENTATONIC = [74, 76, 78, 81, 83, 86, 90]; // D mayor pentatonik

  function AmbientMusic(opts) {
    opts = opts || {};
    this.src = opts.src || "";
    this.volume = typeof opts.volume === "number" ? opts.volume : 0.6;
    this.playing = false;
    this.mode = null;      // "synth" | "file"
    this.ctx = null;
    this.audio = null;
    this._timer = null;
    this._stopTimer = null;
    this._fileFailed = false;
    this._step = 0;
    this._next = 0;
    this._melody = 3;
    this.onchange = null;
    this._bindVisibility();
  }

  /* ---------- API publik ---------- */
  AmbientMusic.prototype.play = function () {
    var self = this;
    if (this.playing) return Promise.resolve();
    this.playing = true;
    this._emit();

    var attempt = Promise.resolve(false);
    if (this.src && !this._fileFailed) attempt = this._playFile();

    return attempt.then(function (usedFile) {
      if (usedFile) return;
      return self._playSynth();
    }).catch(function (err) {
      self.playing = false;
      self._emit();
      throw err;
    });
  };

  AmbientMusic.prototype.pause = function () {
    if (!this.playing) return;
    this.playing = false;
    this._emit();
    var self = this;

    if (this.mode === "file" && this.audio) {
      this._fadeAudio(0, 500, function () { if (!self.playing) self.audio.pause(); });
      return;
    }
    if (this.ctx && this.master) {
      var now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(this.master.gain.value, now);
      this.master.gain.linearRampToValueAtTime(0.0001, now + 0.6);
      clearTimeout(this._stopTimer);
      this._stopTimer = setTimeout(function () {
        if (self.playing) return;
        clearInterval(self._timer); self._timer = null;
        if (self.ctx && self.ctx.state === "running") self.ctx.suspend();
      }, 700);
    }
  };

  AmbientMusic.prototype.toggle = function () {
    return this.playing ? (this.pause(), Promise.resolve()) : this.play();
  };

  AmbientMusic.prototype.setVolume = function (v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (!this.playing) return;
    if (this.mode === "file" && this.audio) this.audio.volume = this.volume;
    if (this.mode === "synth" && this.ctx) {
      var now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(this.master.gain.value, now);
      this.master.gain.linearRampToValueAtTime(this._gainFor(this.volume), now + 0.15);
    }
  };

  AmbientMusic.prototype._emit = function () { if (this.onchange) this.onchange(this.playing, this.mode); };
  AmbientMusic.prototype._gainFor = function (v) { return Math.pow(v, 1.6) * 0.9; };

  /* ---------- Mode file (opsional) ---------- */
  AmbientMusic.prototype._playFile = function () {
    var self = this;
    return new Promise(function (resolve, reject) {
      if (!self.audio) {
        self.audio = new Audio(self.src);
        self.audio.loop = true;
        self.audio.preload = "auto";
      }
      var a = self.audio;
      a.volume = 0;
      var p = a.play();
      if (!p || !p.then) { resolve(true); return; }
      p.then(function () {
        self.mode = "file";
        self._fadeAudio(self.volume, 1800);
        self._emit();
        resolve(true);
      }).catch(function (err) {
        if (err && err.name === "NotAllowedError") { reject(err); return; }
        self._fileFailed = true; // file tidak ada: pakai musik generatif
        resolve(false);
      });
    });
  };

  AmbientMusic.prototype._fadeAudio = function (to, ms, done) {
    var a = this.audio; if (!a) return;
    clearInterval(this._fadeTimer);
    var from = a.volume, t0 = performance.now(), self = this;
    this._fadeTimer = setInterval(function () {
      var k = Math.min(1, (performance.now() - t0) / ms);
      a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k >= 1) { clearInterval(self._fadeTimer); if (done) done(); }
    }, 40);
  };

  /* ---------- Mode synth ---------- */
  AmbientMusic.prototype._playSynth = function () {
    var self = this;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return Promise.reject(new Error("Web Audio tidak didukung"));
    if (!this.ctx) { this._build(new AC()); }
    this.mode = "synth";
    clearTimeout(this._stopTimer);

    return this.ctx.resume().then(function () {
      var now = self.ctx.currentTime;
      if (self._next < now + 0.05) self._next = now + 0.08;
      if (!self._timer) self._timer = setInterval(function () { self._tick(); }, 100);
      self._tick();
      self.master.gain.cancelScheduledValues(now);
      self.master.gain.setValueAtTime(Math.max(self.master.gain.value, 0.0001), now);
      self.master.gain.linearRampToValueAtTime(self._gainFor(self.volume), now + 2.4);
      self._emit();
    });
  };

  AmbientMusic.prototype._tick = function () {
    var ctx = this.ctx;
    while (this._next < ctx.currentTime + 1.2) {
      this._scheduleStep(this._next, this._step);
      this._next += STEP;
      this._step++;
    }
  };

  /* Graf audio: master -> kompresor -> output, dengan reverb dan delay */
  AmbientMusic.prototype._build = function (ctx) {
    this.ctx = ctx;
    var master = ctx.createGain();
    master.gain.value = 0.0001;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 24; comp.ratio.value = 3;
    comp.attack.value = 0.01; comp.release.value = 0.3;
    master.connect(comp); comp.connect(ctx.destination);
    this.master = master;

    // Reverb: impuls noise yang meluruh
    var conv = ctx.createConvolver();
    conv.buffer = this._impulse(ctx, 3.4, 2.4);
    var revOut = ctx.createGain(); revOut.gain.value = 0.85;
    conv.connect(revOut); revOut.connect(master);
    this.reverbIn = conv;

    // Delay dotted-eighth dengan feedback yang digelapkan
    var dly = ctx.createDelay(2); dly.delayTime.value = BEAT * 0.75;
    var fb = ctx.createGain(); fb.gain.value = 0.36;
    var tone = ctx.createBiquadFilter(); tone.type = "lowpass"; tone.frequency.value = 2400;
    var dlyIn = ctx.createGain(); dlyIn.gain.value = 1;
    var dlyOut = ctx.createGain(); dlyOut.gain.value = 0.5;
    dlyIn.connect(dly); dly.connect(tone); tone.connect(fb); fb.connect(dly);
    tone.connect(dlyOut); dlyOut.connect(master); dlyOut.connect(conv);
    this.delayIn = dlyIn;

    this.bus = {
      pad:   this._bus(0.9, 0.55, 0),
      pluck: this._bus(0.9, 0.4, 0.55),
      bell:  this._bus(0.9, 0.8, 0.5),
      bass:  this._bus(1, 0.05, 0),
      perc:  this._bus(1, 0.12, 0)
    };

    // Noise untuk hi-hat halus
    var len = ctx.sampleRate;
    var nb = ctx.createBuffer(1, len, ctx.sampleRate), d = nb.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = nb;
  };

  AmbientMusic.prototype._bus = function (level, rev, dly) {
    var ctx = this.ctx, g = ctx.createGain(); g.gain.value = level;
    g.connect(this.master);
    if (rev) { var r = ctx.createGain(); r.gain.value = rev; g.connect(r); r.connect(this.reverbIn); }
    if (dly) { var d = ctx.createGain(); d.gain.value = dly; g.connect(d); d.connect(this.delayIn); }
    return g;
  };

  AmbientMusic.prototype._impulse = function (ctx, seconds, decay) {
    var rate = ctx.sampleRate, len = Math.floor(rate * seconds);
    var buf = ctx.createBuffer(2, len, rate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  };

  /* ---------- Penjadwalan nada ---------- */
  AmbientMusic.prototype._scheduleStep = function (t, n) {
    var bar = Math.floor(n / BAR_STEPS);
    var s = n % BAR_STEPS;
    var chord = PROGRESSION[bar % PROGRESSION.length];
    var cycle = Math.floor(bar / PROGRESSION.length);
    var breath = cycle % 4 === 3;          // setiap siklus ke-4: lebih tenang
    var barDur = BEAT * 4;

    if (s === 0) {
      this._pad(t, chord.pad, barDur + 0.25);
      if (bar >= 1) this._bass(t, chord.bass, barDur * 0.92);
    }

    if (bar >= 2) {                         // arpeggio masuk di bar ke-3
      var pat = ARP_PATTERNS[bar % ARP_PATTERNS.length];
      var offs = chord.minor ? ARP_MINOR : ARP_MAJOR;
      if (Math.random() > 0.1 || s % 4 === 0) {
        var vel = (s % 2 === 0 ? 1 : 0.7) * (breath ? 0.65 : 1);
        this._pluck(t, chord.arp + offs[pat[s]], vel);
      }
    }

    if (bar >= 3 && (s === 0 || s === 3 || s === 6) && Math.random() < 0.38) {
      this._melody = Math.max(0, Math.min(PENTATONIC.length - 1, this._melody + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
      this._bell(t, PENTATONIC[this._melody]);
    }

    if (bar >= 4 && !breath) {              // denyut halus setelah build-up
      if (s === 0 || s === 4) this._kick(t);
      if (s % 2 === 1) this._hat(t);
    }
  };

  AmbientMusic.prototype._pad = function (t, notes, dur) {
    var ctx = this.ctx, peak = 0.026;
    var f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1300; f.Q.value = 0.3;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 1.1);
    g.gain.setValueAtTime(peak, t + dur);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.8);
    f.connect(g); g.connect(this.bus.pad);
    notes.forEach(function (m) {
      [-7, 7].forEach(function (cents) {
        var o = ctx.createOscillator(); o.type = "sawtooth";
        o.frequency.value = mtof(m); o.detune.value = cents;
        o.connect(f); o.start(t); o.stop(t + dur + 1.9);
      });
    });
  };

  AmbientMusic.prototype._bass = function (t, midi, dur) {
    var ctx = this.ctx, g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.2, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.14, t + 0.4);
    g.gain.setValueAtTime(0.14, t + dur - 0.1);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.35);
    g.connect(this.bus.bass);
    var o1 = ctx.createOscillator(); o1.type = "sine"; o1.frequency.value = mtof(midi);
    var o2 = ctx.createOscillator(); o2.type = "triangle"; o2.frequency.value = mtof(midi) * 2;
    var g2 = ctx.createGain(); g2.gain.value = 0.22;
    o1.connect(g); o2.connect(g2); g2.connect(g);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.4); o2.stop(t + dur + 0.4);
  };

  AmbientMusic.prototype._pluck = function (t, midi, vel) {
    var ctx = this.ctx, f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = "lowpass"; f.Q.value = 0.7;
    f.frequency.setValueAtTime(4200, t);
    f.frequency.exponentialRampToValueAtTime(1100, t + 0.35);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel * 0.1, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
    var o1 = ctx.createOscillator(); o1.type = "triangle"; o1.frequency.value = mtof(midi);
    var o2 = ctx.createOscillator(); o2.type = "sine"; o2.frequency.value = mtof(midi) * 2;
    var g2 = ctx.createGain(); g2.gain.value = 0.35;
    o1.connect(f); o2.connect(g2); g2.connect(f);
    f.connect(g); g.connect(this.bus.pluck);
    o1.start(t); o2.start(t); o1.stop(t + 1); o2.stop(t + 1);
  };

  AmbientMusic.prototype._bell = function (t, midi) {
    var ctx = this.ctx, g = ctx.createGain(), base = mtof(midi);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.055, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    g.connect(this.bus.bell);
    [[1, 1], [2.76, 0.16], [5.4, 0.05]].forEach(function (p) {
      var o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = base * p[0];
      var pg = ctx.createGain(); pg.gain.value = p[1];
      o.connect(pg); pg.connect(g); o.start(t); o.stop(t + 3.3);
    });
  };

  AmbientMusic.prototype._kick = function (t) {
    var ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.2, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    o.connect(g); g.connect(this.bus.perc);
    o.start(t); o.stop(t + 0.4);
  };

  AmbientMusic.prototype._hat = function (t) {
    var ctx = this.ctx, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = this.noise; f.type = "highpass"; f.frequency.value = 7000;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(rand(0.012, 0.02), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    src.connect(f); f.connect(g); g.connect(this.bus.perc);
    src.start(t, rand(0, 0.8), 0.1);
  };

  /* Jeda otomatis ketika tab tidak terlihat (hemat baterai) */
  AmbientMusic.prototype._bindVisibility = function () {
    var self = this;
    document.addEventListener("visibilitychange", function () {
      if (!self.playing) return;
      if (document.hidden) {
        if (self.mode === "synth" && self.ctx) self.ctx.suspend();
        if (self.mode === "file" && self.audio) self.audio.pause();
      } else {
        if (self.mode === "synth" && self.ctx) self.ctx.resume();
        if (self.mode === "file" && self.audio) self.audio.play().catch(function () {});
      }
    });
  };

  /* Render offline (untuk pengujian / ekspor ke file bila diperlukan) */
  AmbientMusic.renderOffline = function (seconds, sampleRate) {
    seconds = seconds || 48; sampleRate = sampleRate || 44100;
    var ctx = new OfflineAudioContext(2, Math.floor(sampleRate * seconds), sampleRate);
    var m = new AmbientMusic();
    m._build(ctx);
    m.master.gain.value = m._gainFor(0.6);
    var t = 0, n = 0;
    while (t < seconds) { m._scheduleStep(t, n); t += STEP; n++; }
    return ctx.startRendering();
  };

  global.AmbientMusic = AmbientMusic;
})(window);
