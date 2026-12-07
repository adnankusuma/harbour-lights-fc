// Harbour Lights FC — generated sound: every noise is synthesised with WebAudio,
// so the game ships no audio files. A kick thumps, a post clangs, the crowd swells.

export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function noise(dur, gain, filterFreq, swell) {
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const g = ac.createGain();
    if (swell) {
      g.gain.setValueAtTime(0.001, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(gain, ac.currentTime + dur * 0.25);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    } else {
      g.gain.setValueAtTime(gain, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    }
    src.connect(filter).connect(g).connect(ac.destination);
    src.start();
  }

  return {
    unlock() { ensure(); },
    kick(strength = 0.6) {
      tone(120, 0.12, 'sine', 0.25 * strength, 45);
      noise(0.06, 0.1 * strength, 900, false);
    },
    postClang() {
      tone(1240, 0.5, 'triangle', 0.16, 1180);
      tone(1860, 0.32, 'sine', 0.08, 1790);
    },
    tackle() {
      noise(0.14, 0.16, 500, false);
      tone(90, 0.1, 'sine', 0.14, 55);
    },
    goalCheer() {
      noise(2.2, 0.3, 1100, true);
      tone(523, 0.18, 'triangle', 0.07);
      setTimeout(() => tone(659, 0.18, 'triangle', 0.07), 120);
      setTimeout(() => tone(784, 0.3, 'triangle', 0.08), 240);
    },
    whistle(long = false) {
      const ac = ensure();
      if (!ac) return;
      const dur = long ? 0.9 : 0.35;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'square';
      osc.frequency.value = 2350;
      const lfo = ac.createOscillator();
      const lfoGain = ac.createGain();
      lfo.frequency.value = 38;
      lfoGain.gain.value = 320;
      lfo.connect(lfoGain).connect(osc.frequency);
      g.gain.setValueAtTime(0.05, ac.currentTime);
      g.gain.setValueAtTime(0.05, ac.currentTime + dur - 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(g).connect(ac.destination);
      osc.start();
      lfo.start();
      osc.stop(ac.currentTime + dur);
      lfo.stop(ac.currentTime + dur);
    },
  };
}
