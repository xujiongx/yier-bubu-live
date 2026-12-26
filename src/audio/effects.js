// Render each sound on first use. Even a shower of droplets needs only one
// playback node, and overlapping sounds can share the same immutable buffer.
const banks = new WeakMap();
const tau = 2 * Math.PI;

function render(ctx, name) {
  const rate = ctx.sampleRate;
  const samples = new Float32Array(rate);
  let length = 0;
  function layer(start, duration, level, attack, wave) {
    const offset = Math.round(rate * start);
    const count = Math.round(rate * duration);
    length = Math.max(length, offset + count);
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const rise = i / rate / attack;
      const envelope = rise < 1 ? rise * (2 - rise) : ((1 - t) / (1 - attack / duration)) ** 3;
      samples[offset + i] += level * envelope * wave(t);
    }
  }

  function tone(start, duration, from, to, level, attack = 0.002) {
    let phase = 0;
    layer(start, duration, level, attack, (t) => {
      const frequency = to + (from - to) * (1 - t) ** 4;
      phase += (tau * frequency) / rate;
      return Math.sin(phase);
    });
  }

  // A damped resonator colors a burst of noise, from felt to porcelain.
  function rustle(start, duration, frequency, width, level, attack = 0.003) {
    const angle = (tau * frequency) / rate;
    const r = Math.exp((-Math.PI * width) / rate);
    const feedback = 2 * r * Math.cos(angle);
    const drive = Math.sin(angle) * Math.sqrt(6 * (1 - r * r));
    let last = 0,
      previous = 0;
    layer(start, duration, level, attack, () => {
      const value = drive * (Math.random() - 0.5) + feedback * last - r * r * previous;
      previous = last;
      last = value;
      return value;
    });
  }

  let peak = 0.24;
  switch (name) {
    case 'tap':
      tone(0, 0.089, 805, 343, 1);
      rustle(0, 0.031, 1600, 900, 0.14);
      peak = 0.16;
      break;
    case 'wood':
      for (const t of [0, 0.136]) {
        rustle(t, 0.058, 1120, 790, 0.47);
        tone(t, 0.165, 430, 294, 1);
        tone(t, 0.093, 760, 682, 0.44);
      }
      break;
    case 'bell':
      for (const ratio of [1, 2.013, 2.79, 4.24])
        tone(0, 0.96 / Math.sqrt(ratio), 860 * ratio, 860 * ratio, 1 / ratio, 0.005);
      peak = 0.18;
      break;
    case 'pop':
      tone(0, 0.144, 216, 770, 1, 0.015);
      tone(0.016, 0.113, 348, 1140, 0.37);
      break;
    case 'page':
      rustle(0, 0.35, 2610, 2310, 0.49, 0.102);
      rustle(0.107, 0.239, 1200, 640, 0.69, 0.024);
      rustle(0.237, 0.161, 750, 440, 0.45);
      break;
    case 'rustle':
      rustle(0, 0.72, 836, 652, 0.61, 0.203);
      rustle(0.035, 0.55, 2160, 1400, 0.19, 0.292);
      peak = 0.18;
      break;
    case 'crunch':
      for (const t of [0, 0.052, 0.09, 0.236, 0.28]) {
        rustle(t, 0.081, 2370, 1380, t ? 0.53 : 0.94, 0.001);
        rustle(t, 0.108, 681, 410, 0.76);
      }
      break;
    case 'step':
      rustle(0, 0.15, 570, 540, 0.28, 0.009);
      tone(0.007, 0.14, 190, 82, 1, 0.012);
      rustle(0.05, 0.095, 1050, 900, 0.09);
      peak = 0.21;
      break;
    case 'hug':
      rustle(0, 0.45, 480, 520, 0.45, 0.073);
      tone(0.04, 0.32, 234, 110, 1, 0.042);
      tone(0.108, 0.25, 365, 552, 0.36, 0.066);
      break;
    case 'heart':
      for (const delay of [0, 0.177]) {
        const strength = delay ? 0.68 : 1;
        tone(delay, 0.196, 132, 61, strength, 0.012);
        tone(delay, 0.136, 264, 122, 0.41 * strength, 0.009);
      }
      peak = 0.31;
      break;
    case 'clink':
      rustle(0, 0.029, 2150, 1200, 0.26);
      tone(0, 0.39, 1375, 1373, 1);
      tone(0, 0.24, 2285, 2285, 0.59);
      tone(0, 0.11, 3680, 3680, 0.22);
      peak = 0.19;
      break;
    case 'sip':
      rustle(0, 0.52, 1750, 1350, 0.39, 0.19);
      rustle(0.05, 0.41, 790, 231, 0.32, 0.12);
      for (let i = 0; i < 9; i++) {
        const f = 410 + Math.random() * 320;
        tone(0.1 + i * 0.033, 0.048, f, f * 1.56, 0.56);
      }
      tone(0.405, 0.12, 345, 165, 0.81, 0.012);
      break;
    case 'clap':
      for (const delay of [0, 0.009, 0.023]) rustle(delay, 0.067, 1280, 1060, 0.7, 0.001);
      rustle(0.024, 0.18, 770, 806, 0.48);
      peak = 0.29;
      break;
    case 'shutter':
      for (const delay of [0, 0.104]) {
        rustle(delay, 0.049, 3100, 1610, 0.49, 0.001);
        rustle(delay + 0.012, 0.092, 906, 610, 0.81);
        tone(delay + 0.014, 0.091, 522, 207, 1);
      }
      peak = 0.32;
      break;
    case 'water':
      rustle(0, 0.91, 1640, 1380, 0.31, 0.24);
      for (let i = 0; i < 27; i++) {
        const f = 495 + 1390 * Math.random();
        tone((i + Math.random()) * 0.031, 0.097, f, f * 1.68, 0.25 + Math.random() * 0.7);
      }
      break;
    case 'switch':
      rustle(0, 0.032, 2100, 1010, 0.68, 0.001);
      rustle(0.029, 0.069, 860, 350, 1, 0.001);
      break;
    case 'surprise':
      tone(0, 0.238, 240, 710, 1, 0.019);
      tone(0, 0.185, 480, 1420, 0.23, 0.033);
      break;
    case 'twinkle':
      for (const f of [1570, 1581, 2486, 3571]) tone(0, 0.648, f, f, 1570 / f, 0.016);
      peak = 0.16;
      break;
    case 'yawn':
      rustle(0, 0.84, 520, 378, 0.62, 0.28);
      rustle(0.22, 0.68, 1090, 852, 0.39, 0.14);
      tone(0.235, 0.59, 350, 213, 0.47, 0.094);
      break;
    default:
      return null;
  }
  let max = 0;
  for (let i = 0; i < length; i++) max = Math.max(max, Math.abs(samples[i]));
  const buffer = ctx.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (samples[i] * peak) / max;
  return buffer;
}

export function playEffect(ctx, output, name, at = ctx.currentTime) {
  if (!banks.has(ctx)) banks.set(ctx, new Map());
  const bank = banks.get(ctx);
  const buffer = bank.get(name) ?? render(ctx, name);
  if (!buffer) return;
  bank.set(name, buffer);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  if (name === 'step' || name === 'clap') source.playbackRate.value = 0.94 + Math.random() * 0.12;
  source.connect(output);
  source.onended = () => source.disconnect();
  source.start(at);
  return source;
}
