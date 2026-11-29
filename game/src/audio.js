// Sound, synthesized live with WebAudio: no audio files, nothing to fetch.
// Every effect is a short oscillator/noise burst shaped by an envelope.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let noiseBuf = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      const len = Math.floor(ctx.sampleRate * 0.25);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (muted) return;
    const ac = ensure();
    if (!ac || !noiseBuf) return;
    const t0 = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    swing() { noise(0.09, 0.12, 1800); },
    hit() { noise(0.12, 0.3, 900); tone(160, 0.1, 'square', 0.12, 70); },
    heavyHit() { noise(0.2, 0.4, 600); tone(110, 0.18, 'square', 0.18, 45); },
    block() { tone(520, 0.07, 'triangle', 0.14, 380); noise(0.05, 0.1, 3000); },
    jump() { tone(280, 0.12, 'sine', 0.1, 520); },
    special() { tone(220, 0.28, 'sawtooth', 0.14, 880); noise(0.2, 0.12, 2400); },
    ko() { tone(392, 0.5, 'square', 0.16, 392); tone(523, 0.5, 'square', 0.14, 523); noise(0.4, 0.25, 500); },
    bell() { tone(880, 0.5, 'sine', 0.2, 880); tone(1320, 0.35, 'sine', 0.1, 1320); },
    select() { tone(660, 0.08, 'triangle', 0.14, 660); tone(990, 0.1, 'triangle', 0.12, 990); },
  };
}
