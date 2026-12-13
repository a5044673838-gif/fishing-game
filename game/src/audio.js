// Synthesised sound: no audio files, everything is oscillators and filtered
// noise shaped per event. The context starts on the first user gesture, as
// browsers require; until then every call is a quiet no-op.

let ctx = null;
let master = null;
let muted = false;

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export const isMuted = () => muted;

function tone({ freq, freqEnd, type = 'sine', dur = 0.15, gain = 0.2, delay = 0 }) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.2, gain = 0.15, filterFreq = 1200, delay = 0, sweepTo }) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  filter.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  castWhoosh() {
    noiseBurst({ dur: 0.35, gain: 0.12, filterFreq: 500, sweepTo: 2400 });
  },
  plip() {
    tone({ freq: 620, freqEnd: 240, dur: 0.14, gain: 0.18 });
    noiseBurst({ dur: 0.08, gain: 0.05, filterFreq: 2000 });
  },
  nibble() {
    tone({ freq: 880, dur: 0.06, gain: 0.07 });
  },
  biteDing() {
    tone({ freq: 1320, dur: 0.22, gain: 0.2 });
    tone({ freq: 1760, dur: 0.3, gain: 0.14, delay: 0.07 });
  },
  hookSet() {
    noiseBurst({ dur: 0.12, gain: 0.16, filterFreq: 900, sweepTo: 300 });
    tone({ freq: 300, freqEnd: 520, type: 'triangle', dur: 0.12, gain: 0.14 });
  },
  reelClick() {
    tone({ freq: 2100, type: 'square', dur: 0.025, gain: 0.035 });
  },
  strainCreak() {
    tone({ freq: 140, freqEnd: 110, type: 'sawtooth', dur: 0.18, gain: 0.05 });
  },
  splash(big = false) {
    noiseBurst({ dur: big ? 0.55 : 0.3, gain: big ? 0.3 : 0.16, filterFreq: 900, sweepTo: 350 });
    tone({ freq: 420, freqEnd: 160, dur: 0.25, gain: 0.1 });
  },
  lineSnap() {
    tone({ freq: 2400, freqEnd: 300, type: 'square', dur: 0.16, gain: 0.16 });
    noiseBurst({ dur: 0.1, gain: 0.1, filterFreq: 3000 });
  },
  coin() {
    tone({ freq: 1568, dur: 0.1, gain: 0.14 });
    tone({ freq: 2093, dur: 0.22, gain: 0.14, delay: 0.08 });
  },
  buy() {
    tone({ freq: 1047, dur: 0.1, gain: 0.14 });
    tone({ freq: 1319, dur: 0.1, gain: 0.14, delay: 0.09 });
    tone({ freq: 1568, dur: 0.24, gain: 0.16, delay: 0.18 });
  },
  denied() {
    tone({ freq: 220, type: 'triangle', dur: 0.16, gain: 0.12 });
    tone({ freq: 185, type: 'triangle', dur: 0.22, gain: 0.12, delay: 0.12 });
  },
  dayEnd() {
    [523, 659, 784, 1047].forEach((f, i) =>
      tone({ freq: f, type: 'triangle', dur: 0.4, gain: 0.13, delay: i * 0.16 }));
  },
};
