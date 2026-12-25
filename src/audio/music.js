import { durations } from '../characters/code-actors.js';

// Bass and three inner voices, in MIDI pitches. The upper line in each bar
// moves in eighth notes. Zeros let the preceding note ring out.
const Bb = [46, 53, 57, 62],
  BbD = [50, 53, 58, 62],
  Cm = [48, 55, 58, 63],
  Dm = [50, 53, 57, 60],
  D7 = [45, 54, 60, 62],
  Eb = [39, 55, 58, 62],
  EbG = [43, 55, 58, 63],
  EbF = [41, 55, 58, 63],
  F7 = [41, 51, 57, 60],
  Gm = [43, 53, 58, 62],
  Ab = [44, 55, 60, 63];

const scores = {
  // A lilting 6/8, with a second answer an octave below the first.
  day: [
    [Bb, 0, 65, 69, 72, 0, 70],
    [Dm, 69, 0, 65, 0, 0, 62],
    [Eb, 67, 0, 70, 0, 74, 0],
    [EbF, 72, 0, 0, 0, 0, 0],
    [Gm, 0, 65, 67, 74, 0, 70],
    [BbD, 72, 0, 65, 0, 0, 0],
    [Cm, 63, 0, 67, 70, 0, 67],
    [F7, 65, 0, 0, 0, 60, 0],
    [Ab, 63, 0, 72, 0, 0, 70],
    [EbG, 67, 0, 63, 0, 0, 0],
    [D7, 66, 0, 69, 72, 0, 74],
    [Gm, 70, 0, 0, 0, 0, 0],
    [Eb, 0, 67, 70, 74, 0, 77],
    [BbD, 72, 0, 70, 0, 0, 65],
    [EbF, 67, 0, 63, 0, 65, 0],
    [Bb, 62, 0, 0, 0, 0, 0],
  ],
  // Slow 3/4 in E-flat with space between the phrases.
  night: [
    [Eb, 67, 0, 0, 0, 65, 0],
    [Gm, 62, 0, 0, 0, 0, 0],
    [Ab, 0, 0, 60, 63, 67, 0],
    [EbG, 70, 0, 0, 0, 0, 0],
    [Cm, 0, 0, 72, 0, 70, 0],
    [Gm, 65, 0, 0, 0, 0, 0],
    [Ab, 63, 0, 60, 0, 0, 58],
    [Bb, 62, 0, 0, 0, 0, 0],
    [EbG, 67, 0, 0, 0, 0, 70],
    [Ab, 72, 0, 0, 0, 67, 0],
    [Cm, 63, 0, 0, 0, 60, 0],
    [Bb, 65, 0, 0, 0, 0, 0],
  ],
  // One four-beat bar per dance cycle. Swing the offbeats, keep feet on time.
  dance: [
    [Bb, 70, 0, 0, 65, 0, 69, 72, 0],
    [Gm, 0, 70, 67, 0, 0, 0, 62, 65],
    [Cm, 67, 0, 0, 70, 0, 72, 0, 67],
    [F7, 69, 0, 0, 0, 65, 0, 0, 0],
    [BbD, 70, 0, 0, 65, 0, 72, 74, 0],
    [Eb, 0, 70, 67, 0, 0, 0, 0, 63],
    [Cm, 0, 67, 70, 0, 72, 0, 0, 70],
    [F7, 69, 0, 65, 0, 0, 0, 0, 0],
    [Gm, 62, 0, 0, 0, 0, 65, 67, 0],
    [D7, 66, 0, 0, 69, 0, 72, 0, 0],
    [Gm, 70, 0, 0, 67, 0, 62, 65, 0],
    [EbF, 0, 63, 0, 65, 0, 0, 0, 0],
    [Bb, 0, 70, 74, 0, 0, 77, 74, 0],
    [Eb, 0, 72, 70, 0, 0, 67, 0, 0],
    [F7, 69, 0, 0, 72, 0, 69, 65, 0],
    [Bb, 62, 0, 0, 0, 0, 0, 0, 65],
  ],
};

// Synthesize one sample per pitch, then reuse it throughout the score.
// Each partial is a damped sine described by [ratio, strength, decay time].
const rate = 24000;
const felt = [
  [1, 1, 0.65],
  [1.004, 0.29, 0.38],
  [2, 0.22, 0.25],
  [3, 0.09, 0.12],
];
const bell = [
  [1, 1, 0.43],
  [2.003, 0.2, 0.21],
  [3.01, 0.085, 0.16],
  [5.4, 0.065, 0.052],
];
const bass = [
  [1, 1, 0.38],
  [2, 0.41, 0.19],
  [3, 0.085, 0.15],
];

function synthesizeKey(pitch, instrument) {
  const samples = new Float32Array(rate * (instrument === felt ? 3 : 2));
  const frequency = 440 * 2 ** ((pitch - 69) / 12);
  for (const [ratio, strength, decay] of instrument) {
    const angle = (2 * Math.PI * frequency * ratio) / rate;
    const r = Math.exp(-1 / (decay * rate));
    const feedback = 2 * r * Math.cos(angle);
    let last = 0;
    let previous = (-strength * Math.sin(angle)) / r;
    const end = Math.min(samples.length, Math.ceil(8 * decay * rate));
    for (let i = 1; i < end; i++) {
      const next = feedback * last - r * r * previous;
      samples[i] += next;
      previous = last;
      last = next;
    }
  }
  const attack = rate * (instrument === felt ? 0.036 : 0.008);
  for (let i = 0; i < attack; i++) samples[i] *= i / attack;
  return samples;
}

// Keep synthesis off the animation loop. Wrapping note tails into the first
// bar lets the audio thread repeat the whole piece without a timer or a gap.
const tracks = new WeakMap();
export function renderMusic(ctx, mode) {
  if (!tracks.has(ctx)) tracks.set(ctx, new Map());
  const cache = tracks.get(ctx);
  if (cache.has(mode)) return cache.get(mode);
  const score = scores[mode];
  const dance = mode === 'dance';
  const night = mode === 'night';
  const bar = dance ? durations.Dance : night ? 3.6 : 2.52;
  const unit = bar / (dance ? 8 : 6);
  const length = Math.round(score.length * bar * rate);
  const buffer = ctx.createBuffer(2, length, rate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  const instruments = new Map([bass, felt, bell].map((voice) => [voice, new Map()]));

  function play(sample, time, duration, level, pan) {
    let offset = Math.round(rate * time);
    const count = Math.min(Math.round(rate * duration), sample.length);
    const release = Math.min(count * 0.42, rate * 0.21);
    for (let i = 0; i < count; i++) {
      if (offset === length) offset = 0;
      const value = sample[i] * level * Math.min(1, (count - i) / release);
      left[offset] += value * (1 - pan);
      right[offset++] += value * (1 + pan);
    }
  }
  function note(voice, pitch, ...args) {
    const keys = instruments.get(voice);
    if (!keys.has(pitch)) keys.set(pitch, synthesizeKey(pitch, voice));
    play(keys.get(pitch), ...args);
  }

  let kick, brush;
  if (dance) {
    kick = new Float32Array(rate * 0.22);
    brush = new Float32Array(rate * 0.12);
    let previous = 0;
    for (let i = 0; i < kick.length; i++) {
      const t = i / rate;
      kick[i] = Math.sin(2 * Math.PI * (65 * t + 1 - Math.exp(-66 * t))) * Math.exp(-17 * t);
      if (i < brush.length) {
        const noise = Math.random() - 0.5;
        brush[i] = (noise - previous) * Math.exp(-33 * t);
        previous = noise;
      }
    }
  }
  score.forEach(([[root, low, mid, high], ...line], index) => {
    const start = index * bar;
    const at = (n) => start + (n + (dance && n % 2 ? 0.13 : 0)) * unit;
    note(bass, root, start, bar * 0.6, night ? 0.067 : 0.095, 0);
    if (dance) {
      note(bass, root + 7, at(4), 0.59, 0.085, 0);
      for (const n of [0, 4]) {
        play(kick, at(n), 0.22, 0.133, 0);
        play(brush, at(n + 2), 0.12, 0.078, 0.19);
        play(brush, at(n + 3), 0.075, 0.031, -0.26);
      }
      for (const n of [1, index % 2 ? 6 : 5]) {
        note(felt, low, at(n), 0.37, 0.048, -0.28);
        note(felt, mid, at(n) + 0.011, 0.32, 0.036, 0.25);
        note(felt, high, at(n) + 0.024, 0.35, 0.032, 0.12);
      }
    } else {
      note(felt, low, at(1), unit * 4, 0.044, -0.24);
      note(felt, mid, at(night ? 2 : 3), unit * 3, 0.037, 0.27);
      note(felt, high, at(index % 2 ? 4 : 2) + 0.022, unit * 2.8, 0.032, -0.13);
    }
    line.forEach((pitch, n) => {
      if (!pitch) return;
      let end = n + 1;
      while (line[end] === 0) end++;
      const level = (night ? 0.055 : dance ? 0.106 : 0.088) * (n % 2 ? 0.85 : 1);
      note(night ? felt : bell, pitch, at(n), (end - n + 0.7) * unit, level, 0.08);
    });
  });
  cache.set(mode, buffer);
  return buffer;
}

export function createMusic(ctx, output) {
  let mode;
  const playing = new Set();
  function fadeOut(seconds) {
    const now = ctx.currentTime;
    // Muting midway through a crossfade should silence both tracks promptly.
    for (const track of playing) {
      const { source, volume } = track;
      if (track.until <= now + seconds) continue;
      track.until = now + seconds;
      const level = volume.gain.value;
      volume.gain.cancelScheduledValues(now);
      volume.gain.setValueAtTime(level, now);
      volume.gain.linearRampToValueAtTime(0, track.until);
      source.stop(track.until);
    }
    mode = null;
  }
  function setMode(next) {
    if (mode === next) return;
    const source = ctx.createBufferSource();
    source.buffer = renderMusic(ctx, next);
    source.loop = true;
    const volume = ctx.createGain();
    volume.gain.value = 0;
    source.connect(volume);
    volume.connect(output);
    const track = { source, volume, until: Infinity };
    source.onended = () => {
      playing.delete(track);
      source.disconnect();
      volume.disconnect();
    };
    fadeOut(0.3);
    const now = ctx.currentTime;
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(1, now + 0.2);
    source.start(now);
    playing.add(track);
    mode = next;
  }
  return { setMode, stop: () => fadeOut(0.06) };
}
