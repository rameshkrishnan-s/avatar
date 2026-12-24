'use strict';
// All sound is synthesised: no audio files. Music is a generative pluck loop per chapter.
const Snd = (() => {
  let ac, master, musicBus, on = true, timer, step = 0, next = 0, mood = 0, fight = false, noiseBuf;
  const SCALES = [
    { root: 57, n: [0, 2, 5, 7, 9], bpm: 92, wave: 'triangle' },
    { root: 53, n: [0, 2, 4, 7, 9], bpm: 80, wave: 'sine' },
    { root: 50, n: [0, 1, 5, 7, 8], bpm: 98, wave: 'triangle' },
    { root: 52, n: [0, 3, 5, 7, 10], bpm: 72, wave: 'sine' }
  ];
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  function init() {
    if (ac) { ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); master = ac.createGain(); master.gain.value = on ? .55 : 0;
    const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = .5; musicBus.connect(master);
    const d = ac.createDelay(1), f = ac.createGain(); d.delayTime.value = .33; f.gain.value = .32;
    musicBus.connect(d); d.connect(f); f.connect(d); f.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    next = ac.currentTime + .1; timer = setInterval(sched, 60);
  }
  function tone(f, t, dur, vol, type = 'sine', to, bus = master) {
    if (!ac) return; const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + .03);
  }
  function noise(t, dur, vol, freq, q = 1, type = 'bandpass', to, bus = master) {
    if (!ac) return; const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  }
  function sched() {
    if (!ac || ac.state !== 'running') return;
    const S = SCALES[mood], len = 60 / S.bpm / 2;
    if (next < ac.currentTime - .5) next = ac.currentTime + .05;
    while (next < ac.currentTime + .2) {
      const b = step % 16, bar = Math.floor(step / 16), r = Math.random(), n = S.n;
      if (b % 8 === 0) tone(hz(S.root - 12 + [0, 5, 7, 0][bar % 4]), next, len * 7, .16, 'triangle', 0, musicBus);
      if (r < (b % 2 ? .3 : .62)) tone(hz(S.root + 12 + n[Math.floor(Math.random() * n.length)] + (Math.random() < .25 ? 12 : 0)), next, .9, .09, S.wave, 0, musicBus);
      if (fight) {
        if (b % 4 === 0) tone(110, next, .2, .4, 'sine', 45, musicBus);
        if (b % 4 === 2 || r < .2) noise(next, .06, .12, 5200, 1, 'highpass', 0, musicBus);
        if (b === 6 || b === 14) noise(next, .14, .2, 1200, 1, 'bandpass', 0, musicBus);
        if (b % 2 === 0) tone(hz(S.root - 12 + n[(b / 2 + bar) % n.length]), next, .16, .1, 'sawtooth', 0, musicBus);
      }
      next += len; step++;
    }
  }
  const FX = {
    ui: t => tone(660, t, .08, .12, 'triangle'), talk: t => tone(300 + Math.random() * 120, t, .04, .035, 'triangle'),
    swing: t => noise(t, .12, .18, 900, 1.5, 'bandpass', 2600), hit: t => { noise(t, .08, .35, 1500); tone(190, t, .1, .3, 'square', 70); },
    drum: t => { tone(170, t, .28, .7, 'sine', 48); noise(t, .06, .2, 700); }, zap: t => { noise(t, .18, .3, 4200, 3, 'bandpass', 700); tone(1300, t, .14, .1, 'sawtooth', 120); },
    thunder: t => { noise(t, .9, .55, 400, .6, 'lowpass', 60); tone(80, t, .7, .5, 'sine', 30); },
    root: t => { noise(t, .3, .35, 300, 1, 'lowpass', 90); tone(90, t, .28, .4, 'triangle', 50); }, heal: t => [0, 4, 7, 12].forEach((n, i) => tone(hz(72 + n), t + i * .07, .4, .1)),
    gust: t => { noise(t, .38, .34, 500, 1.2, 'bandpass', 2900); noise(t + .05, .3, .12, 1800, 2, 'bandpass', 700); },
    stone: t => { noise(t, .32, .5, 420, .8, 'lowpass', 90); tone(74, t, .3, .5, 'triangle', 38); noise(t + .07, .1, .18, 1700, 2); },
    lash: t => { noise(t, .2, .26, 700, 1.4, 'bandpass', 3000); tone(620, t + .03, .13, .12, 'sine', 240); },
    ice: t => { noise(t, .5, .16, 5200, 3, 'bandpass', 2400); [1900, 2500, 3300].forEach((f, i) => tone(f, t + i * .05, .5, .07)); },
    steam: t => { noise(t, .7, .4, 3200, .7, 'highpass', 900); tone(90, t, .3, .4, 'sine', 40); },
    ink: t => { tone(520, t, .16, .2, 'sine', 180); noise(t, .1, .08, 800); }, whirl: t => noise(t, 1.1, .3, 250, 3, 'bandpass', 900),
    fire: t => noise(t, .16, .1, 700, .8, 'bandpass', 300), boom: t => { noise(t, .5, .5, 900, .7, 'lowpass', 80); tone(120, t, .4, .5, 'sine', 35); },
    glass: t => [2100, 2890, 3470, 4200].forEach((f, i) => tone(f, t + i * .018, .25, .08)), dash: t => noise(t, .2, .22, 600, 1, 'bandpass', 2400),
    hurt: t => { tone(240, t, .2, .35, 'sawtooth', 90); }, down: t => tone(330, t, .8, .3, 'triangle', 70),
    warn: t => tone(520, t, .1, .1, 'square'), freeze: t => { tone(1600, t, 1.2, .14, 'sine', 200); }, swap: t => { tone(440, t, .08, .14, 'triangle'); tone(660, t + .06, .1, .14, 'triangle'); },
    bell: t => [1, 2.01, 2.99, 4.2, 5.4].forEach((m, i) => tone(196 * m, t, 3.6 / (i * .6 + 1), .3 / (i + 1))),
    wake: t => [0, 5, 9, 12, 17].forEach((n, i) => tone(hz(67 + n), t + i * .09, .7, .11, 'triangle')),
    emote: t => [0, 7].forEach((n, i) => tone(hz(74 + n), t + i * .08, .2, .09, 'triangle'))
  };
  const last = {};
  return {
    init, play(n) { if (!ac || !on) return; const t = ac.currentTime; if (last[n] && t - last[n] < .035) return; last[n] = t; FX[n]?.(t); },
    mood(i) { mood = i; }, fight(v) { fight = v; }, get on() { return on; },
    toggle() { on = !on; if (master) master.gain.value = on ? .55 : 0; return on; }, pause(p) { if (ac) p ? ac.suspend() : ac.resume(); }
  };
})();
