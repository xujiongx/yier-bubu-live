import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate } from 'node:timers/promises';
import { createMusic } from '../src/audio/music.js';
import { createSound } from '../src/audio/sound.js';

// Inspect the timing and lifetime of the playback nodes. The separate audio
// test checks the actual PCM at the loop points and the dance tempo.
const output = {};
const sources = [];
const node = () => ({
  connect(destination) {
    this.destination = destination;
  },
  disconnect() {
    this.disconnected = true;
  },
});
const ctx = {
  currentTime: 0,
  sampleRate: 24000,
  state: 'suspended',
  async resume() {
    this.state = 'running';
  },
  async suspend() {
    this.state = 'suspended';
  },
  async decodeAudioData(name) {
    const wave = readFileSync(new URL('../public' + name, import.meta.url));
    return { name, duration: (wave.length - 44) / 48000 };
  },
  createBuffer(count, length) {
    const data = Array.from({ length: count }, () => new Float32Array(length));
    return { getChannelData: (index) => data[index] };
  },
  createBufferSource() {
    const source = {
      ...node(),
      playbackRate: {},
      start(time) {
        this.started = time;
      },
      stop(time) {
        this.stopped = time;
      },
    };
    sources.push(source);
    return source;
  },
  createGain() {
    const gain = {
      cancelScheduledValues() {},
      setTargetAtTime(value) {
        this.value = value;
      },
      setValueAtTime(value) {
        this.value = value;
      },
      linearRampToValueAtTime(value, time) {
        this.value = value;
        this.until = time;
      },
    };
    return { ...node(), gain };
  },
};

const music = createMusic(ctx, output);
assert.equal(sources.length, 0);
music.setMode('day');
music.setMode('day');
assert.equal(sources.length, 1, 'Selecting the active song should keep its place');
const [day] = sources;
assert.ok(day.loop && day.started === 0);
assert.equal(day.destination.destination, output);
assert.equal(day.destination.gain.value, 1);
assert.ok(day.destination.gain.until > day.started);

ctx.currentTime = 3;
music.setMode('night');
const night = sources[1];
assert.notEqual(day.buffer, night.buffer);
assert.ok(day.stopped > night.started, 'Tracks should overlap during a crossfade');
assert.equal(day.destination.gain.value, 0);
assert.equal(day.destination.gain.until, day.stopped);

ctx.currentTime += 0.05;
music.stop();
music.stop();
for (const source of sources) {
  const release = source.stopped - ctx.currentTime;
  assert.ok(release > 0 && release < 0.1, 'Stop both sides of the crossfade promptly');
  assert.equal(source.destination.gain.until, source.stopped);
  assert.equal(source.destination.gain.value, 0);
  source.onended();
  assert.ok(source.disconnected && source.destination.disconnected);
}
ctx.currentTime += 1;
const restarted = createMusic(ctx, output);
restarted.setMode('night');
assert.equal(sources[2].buffer, night.buffer, 'Reuse the rendered track after unmuting');
restarted.stop();
console.log('Music playback checks passed');

// Drive the same gesture, timing, visibility and storage paths as the page.
const listeners = {};
globalThis.document = {
  hidden: false,
  addEventListener(type, fn) {
    listeners[type] = fn;
  },
};
globalThis.window = {
  AudioContext: class {
    constructor() {
      return ctx;
    }
  },
};
globalThis.localStorage = new Map();
localStorage.setItem = localStorage.set;
localStorage.getItem = localStorage.get;
globalThis.performance = { now: () => ctx.currentTime * 1000 };
const requests = [];
globalThis.fetch = async (path) => {
  requests.push(path);
  return { ok: true, arrayBuffer: async () => path };
};
const sound = createSound(assert.fail);
assert.equal(ctx.state, 'suspended');
listeners.pointerup();
assert.equal(ctx.state, 'running');
assert.equal(sources.at(-1).buffer, day.buffer);
const voices = () => sources.filter((s) => s.buffer.name);
sound.perform('Hug');
sound.perform('Tea', ctx.currentTime + 0.4);
await setImmediate();
const [offer, reply] = voices();
assert.deepEqual(
  voices().map((s) => s.buffer.name),
  ['/voices/bubu-tea.wav', '/voices/yier-tea.wav'],
);
assert.equal(offer.started, ctx.currentTime + 0.4);
assert.ok(reply.started > offer.started + offer.buffer.duration);
const tea = sources.filter((s) => !s.loop && !s.buffer.name && !s.stopped);
assert.equal(tea.length, 3);
sound.setNight(true);
assert.ok(reply.stopped < reply.started);
assert.ok(
  tea.every((s) => !s.stopped),
  'Changing the time must not silence the cups',
);
sound.perform('Walk');
assert.ok(
  tea.every((s) => s.stopped < s.started),
  'Changing the pose cancels future effects',
);
sound.perform('Wow', ctx.currentTime, [1]);
await setImmediate();
assert.equal(voices().at(-1).buffer.name, '/voices/bubu-wow.wav');
sound.stop();
assert.ok(voices().at(-1).stopped);
sound.perform('Cheer', ctx.currentTime, [0, 1]);
await setImmediate();
const [a, b] = voices().slice(-2);
assert.ok(b.started >= a.started + a.buffer.duration + 0.1);
sound.set('voice', 0);
assert.ok(b.stopped < b.started);
const before = requests.length;
sound.perform('Pout', ctx.currentTime, [0]);
assert.equal(requests.length, before);
sound.set('voice', 0.71);
sound.set('muted', true);
document.hidden = true;
listeners.visibilitychange();
document.hidden = false;
listeners.visibilitychange();
assert.equal(ctx.state, 'suspended');
sound.set('muted', false);
assert.equal(ctx.state, 'running');
assert.equal(sources.at(-1).buffer, night.buffer);
sound.preview('yier');
await setImmediate();
assert.equal(voices().at(-1).buffer.name, '/voices/yier-hello.wav');
sound.preview('yier');
await setImmediate();
assert.equal(requests.filter((p) => p === '/voices/yier-hello.wav').length, 1);
const count = voices().length;
sound.perform('Wave', ctx.currentTime, [0]);
ctx.currentTime += 3;
await setImmediate();
assert.equal(voices().length, count, 'Discard a line that loaded after the wave ended');
assert.equal(createSound(assert.fail).settings.voice, 0.71);
console.log('Interaction, interruption, mute and voice cache checks passed');
