/* Capy Onsen — audio 100 % généré (Web Audio API). Musique lo-fi kalimba + effets. */
(function (root) {
  'use strict';
  var ctx = null, master, musBus, sfxBus, revIn, noiseBuf;
  var musicOn = true, sfxOn = true;
  var timer = null, nextTime = 0, step = 0, melIdx = 4;
  var BPM = 72, EIGHTH = 60 / BPM / 2;
  // Fmaj7, Em7, Dm7, Cadd9 — doux et rêveur
  var CHORDS = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 62]];
  var SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81]; // do majeur pentatonique
  var PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function impulse(sec, decay) {
    var len = Math.floor(ctx.sampleRate * sec), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c);
      // décroissance exponentielle par multiplication : bien plus léger que Math.pow à chaque échantillon
      var env = 1, k = Math.exp(-decay * 2.3 / len);
      for (var i = 0; i < len; i++) { d[i] = (Math.random() * 2 - 1) * env; env *= k; }
    }
    return buf;
  }

  function init() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { ctx = null; return; }
    master = ctx.createGain(); master.gain.value = 0.85;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 3;
    master.connect(comp); comp.connect(ctx.destination);
    var rev = ctx.createConvolver(); rev.buffer = impulse(1.5, 2.6);
    revIn = ctx.createGain(); revIn.gain.value = 1;
    var revOut = ctx.createGain(); revOut.gain.value = 0.32;
    revIn.connect(rev); rev.connect(revOut); revOut.connect(master);
    musBus = ctx.createGain(); musBus.gain.value = musicOn ? 0.55 : 0; musBus.connect(master);
    var ms = ctx.createGain(); ms.gain.value = 0.7; musBus.connect(ms); ms.connect(revIn);
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 0.8 : 0; sfxBus.connect(master);
    var ss = ctx.createGain(); ss.gain.value = 0.25; sfxBus.connect(ss); ss.connect(revIn);
    var len = ctx.sampleRate; noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var nd = noiseBuf.getChannelData(0); for (var i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;
    nextTime = ctx.currentTime + 0.15; step = 0;
    timer = setInterval(tick, 60);
    document.addEventListener('visibilitychange', function () {
      if (!ctx) return;
      if (document.hidden) ctx.suspend(); else ctx.resume();
    });
  }

  /* ---------- instruments ---------- */
  function env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }
  function pluck(m, t, vel, dest, dec) {
    dest = dest || musBus; dec = dec || 1.3;
    var f = mtof(m);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    env(g, t, 0.006, vel, dec);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dec + 0.1);
    var o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o2.type = 'sine'; o2.frequency.value = f * 4.02;
    env(g2, t, 0.003, vel * 0.28, 0.16);
    o2.connect(g2); g2.connect(dest); o2.start(t); o2.stop(t + 0.3);
  }
  function pad(chord, t, dur) {
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 820; lp.Q.value = 0.4;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.03, t + 1.1);
    g.gain.setValueAtTime(0.03, t + dur - 0.6);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.9);
    lp.connect(g); g.connect(musBus);
    chord.forEach(function (m) {
      [-7, 7].forEach(function (cents) {
        var o = ctx.createOscillator(); o.type = 'triangle';
        o.frequency.value = mtof(m); o.detune.value = cents;
        o.connect(lp); o.start(t); o.stop(t + dur + 1);
      });
    });
  }
  function bass(m, t) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = mtof(m);
    env(g, t, 0.02, 0.09, 1.6);
    o.connect(g); g.connect(musBus); o.start(t); o.stop(t + 1.8);
  }
  function kick(t, v) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.18);
    env(g, t, 0.004, v, 0.22);
    o.connect(g); g.connect(musBus); o.start(t); o.stop(t + 0.3);
  }
  function noise(t, dur, v, type, freq, q, dest) {
    var s = ctx.createBufferSource(); s.buffer = noiseBuf;
    var f = ctx.createBiquadFilter(); f.type = type || 'highpass'; f.frequency.value = freq || 6000; if (q) f.Q.value = q;
    var g = ctx.createGain(); env(g, t, 0.003, v, dur);
    s.connect(f); f.connect(g); g.connect(dest || musBus);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
    return { src: s, filter: f, gain: g };
  }

  function scheduleStep(i, t) {
    if (!musicOn) return;
    var bar = Math.floor(i / 8), pos = i % 8;
    var chord = CHORDS[bar % 4];
    if (pos === 0) { pad(chord, t, EIGHTH * 8); bass(chord[0] - 12, t); }
    if (pos === 0 || pos === 5) kick(t, 0.07);
    if (pos % 2 === 1) noise(t, 0.05, 0.012, 'highpass', 7000);
    // arpège kalimba discret
    if (pos === 0 || pos === 3 || pos === 6) pluck(chord[(pos / 3) % 4 | 0] + 12, t, 0.035, musBus, 1.1);
    // mélodie pentatonique en marche aléatoire
    var p = (pos % 2 === 0) ? 0.5 : 0.22;
    if (bar % 8 === 7 && pos > 3) p = 0.05; // respiration
    if (Math.random() < p) {
      var stepv = [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)];
      melIdx = Math.max(0, Math.min(SCALE.length - 1, melIdx + stepv));
      var sw = (pos % 2 === 1) ? EIGHTH * 0.12 : 0; // léger swing
      pluck(SCALE[melIdx], t + sw, 0.06 + Math.random() * 0.025, musBus, 1.5);
    }
  }
  function tick() {
    if (!ctx || ctx.state !== 'running') return;
    if (nextTime < ctx.currentTime - 0.5) nextTime = ctx.currentTime + 0.05;
    while (nextTime < ctx.currentTime + 0.3) { scheduleStep(step, nextTime); nextTime += EIGHTH; step++; }
  }

  /* ---------- effets ---------- */
  function now() { return ctx.currentTime + 0.01; }
  function ok() { return ctx && sfxOn && ctx.state === 'running'; }
  function blip(f1, f2, dur, v, type) {
    var t = now(), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    env(g, t, 0.005, v, dur); o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }
  var SFX = {
    pick: function () { blip(520, 980, 0.09, 0.22); },
    drop: function () {
      var t = now();
      noise(t, 0.05, 0.25, 'bandpass', 1500, 6, sfxBus);
      var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(190, t + 0.07);
      env(g, t, 0.003, 0.25, 0.08); o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.12);
    },
    match: function (k) {
      k = k || 0; var t = now(), base = 72 + PENTA[Math.min(k, 6)];
      [0, 4, 7, 12].forEach(function (d, i) { pluck(base + d, t + i * 0.065, 0.16, sfxBus, 0.9); });
    },
    splash: function () {
      var t = now();
      var n = noise(t, 0.45, 0.32, 'lowpass', 3200, 1, sfxBus);
      n.filter.frequency.setValueAtTime(3200, t); n.filter.frequency.exponentialRampToValueAtTime(300, t + 0.45);
      var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(260, t + 0.05); o.frequency.exponentialRampToValueAtTime(620, t + 0.17);
      env(g, t + 0.05, 0.01, 0.18, 0.16); o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.3);
    },
    poof: function () {
      var t = now(); noise(t, 0.25, 0.14, 'bandpass', 2400, 1.2, sfxBus);
      pluck(84, t + 0.03, 0.06, sfxBus, 0.5);
    },
    combo: function (n) {
      var t = now();
      for (var i = 0; i < Math.min(n + 1, 6); i++) pluck(76 + PENTA[i + Math.min(n, 4)], t + i * 0.05, 0.1, sfxBus, 0.6);
    },
    win: function () {
      var t = now(), seq = [72, 76, 79, 81, 84, 88];
      seq.forEach(function (m, i) { pluck(m, t + i * 0.12, 0.18, sfxBus, 1.4); });
      pluck(91, t + 0.85, 0.16, sfxBus, 2); pluck(84, t + 0.85, 0.12, sfxBus, 2);
    },
    lose: function () {
      var t = now();
      [76, 72, 69, 64].forEach(function (m, i) {
        var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle';
        o.frequency.value = mtof(m); env(g, t + i * 0.22, 0.02, 0.12, 0.5); o.connect(g); g.connect(sfxBus);
        o.start(t + i * 0.22); o.stop(t + i * 0.22 + 0.6);
      });
    },
    click: function () { blip(900, 700, 0.05, 0.12, 'triangle'); },
    star: function (i) { var t = now(); pluck(84 + PENTA[i * 2], t, 0.2, sfxBus, 1.2); pluck(96 + PENTA[i * 2], t, 0.05, sfxBus, 0.5); },
    error: function () { blip(300, 220, 0.12, 0.14, 'triangle'); },
    wake: function () { var t = now(); pluck(79, t, 0.1, sfxBus, 0.5); pluck(86, t + 0.08, 0.1, sfxBus, 0.5); },
    booster: function () { var t = now(); [67, 72, 79].forEach(function (m, i) { pluck(m, t + i * 0.06, 0.13, sfxBus, 0.8); }); },
    coin: function () { blip(1200, 1800, 0.07, 0.1); }
  };

  function play(name, arg) {
    if (!ok() || !SFX[name]) return;
    try { SFX[name](arg); } catch (e) { /* silencieux */ }
  }
  function setMusic(on) {
    musicOn = !!on;
    if (musBus) musBus.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.2);
  }
  function setSfx(on) {
    sfxOn = !!on;
    if (sfxBus) sfxBus.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.05);
  }

  root.CapyAudio = { init: init, play: play, setMusic: setMusic, setSfx: setSfx, get ready() { return !!ctx; } };
})(typeof self !== 'undefined' ? self : this);
