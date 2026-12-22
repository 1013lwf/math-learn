// 程序化 Web Audio 音效系统（零外部音频依赖，支持静音开关）
(function (global) {
  let ctx = null;
  let muted = false;

  try {
    muted = global.localStorage && global.localStorage.getItem('ga-fraction-pizza-muted') === '1';
  } catch (_) {}

  function getCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, delay, slideTo) {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol || 0.12, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noiseBurst(dur, vol) {
    const c = getCtx();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const gain = c.createGain();
    gain.gain.value = vol || 0.08;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start();
  }

  const SFX = {
    isMuted: function () { return muted; },
    toggleMute: function () {
      muted = !muted;
      try {
        if (global.localStorage) global.localStorage.setItem('ga-fraction-pizza-muted', muted ? '1' : '0');
      } catch (_) {}
      return muted;
    },
    click: function () {
      tone(520, 0.06, 'triangle', 0.08, 0, 660);
    },
    slice: function () {
      noiseBurst(0.075, 0.09);
      tone(880, 0.09, 'triangle', 0.07, 0.01, 420);
    },
    plop: function (on) {
      if (on) tone(360, 0.1, 'sine', 0.12, 0, 620);
      else tone(520, 0.09, 'sine', 0.09, 0, 310);
    },
    serveOk: function (combo) {
      const base = 523.25 * Math.pow(1.06, Math.min(combo || 1, 6) - 1);
      tone(base, 0.12, 'triangle', 0.13, 0);
      tone(base * 1.25, 0.14, 'triangle', 0.13, 0.08);
      tone(base * 1.5, 0.24, 'sine', 0.15, 0.16);
    },
    serveErr: function () {
      tone(280, 0.14, 'sawtooth', 0.07, 0, 210);
      tone(210, 0.2, 'sawtooth', 0.06, 0.12, 165);
    },
    win: function () {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.14, i * 0.09); });
    },
    lose: function () {
      const notes = [392, 349.23, 311.13, 261.63];
      notes.forEach(function (f, i) { tone(f, 0.24, 'sine', 0.1, i * 0.12); });
    },
  };

  global.FractionPizzaSFX = SFX;
})(window);
