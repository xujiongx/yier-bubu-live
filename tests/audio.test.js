import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { cuesFor, dialogueGap } from '../src/audio/cues.js';
import { playEffect } from '../src/audio/effects.js';
import { renderMusic } from '../src/audio/music.js';
import { durations } from '../src/characters/code-actors.js';

// 直接检查生成的 PCM，避免仅凭文件名或一个短促的脉冲判断有声音。
function checkSamples(name, samples) {
  let peak = 0;
  let power = 0;
  for (const value of samples) {
    peak = Math.max(peak, Math.abs(value));
    power += value * value;
  }
  assert.ok(peak < 1, name + ' contains invalid or clipped samples');
  assert.ok(Math.sqrt(power / samples.length) > 0.002, name + ' is too quiet');
}

// 校对实际触发的语音、台词表和发布目录，避免出现缺失或闲置的录音。
const voices = new URL('../public/voices/', import.meta.url);
const files = readdirSync(voices).filter((name) => name.endsWith('.wav'));
const script = JSON.parse(readFileSync(new URL('../docs/voices.json', import.meta.url), 'utf8'));
const used = new Set(['yier-hello', 'bubu-hello']);
const tags = [...Object.keys(durations), 'Day', 'Night', 'Water', 'Rest', 'Home'];
for (const tag of tags) {
  for (const [, line] of cuesFor(tag, [0, 1]).lines) used.add(line);
}
assert.deepEqual(used, new Set(Object.keys(script)));
assert.deepEqual(new Set(files), new Set([...used].map((name) => name + '.wav')));
const lengths = {};
for (const file of files) {
  const wav = readFileSync(new URL(file, voices));
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF', file);
  assert.equal(wav.readUInt32LE(4), wav.length - 8, file);
  assert.equal(wav.toString('ascii', 8, 16), 'WAVEfmt ', file);
  assert.equal(wav.readUInt32LE(16), 16, file);
  assert.equal(wav.readUInt16LE(20), 1, file); // PCM
  assert.equal(wav.readUInt16LE(22), 1, file); // mono
  assert.equal(wav.readUInt32LE(24), 24000, file);
  assert.equal(wav.readUInt16LE(34), 16, file);
  assert.equal(wav.toString('ascii', 36, 40), 'data', file);
  assert.equal(wav.readUInt32LE(40), wav.length - 44, file);
  assert.equal(wav.length % 2, 0, file);
  const samples = new Float32Array((wav.length - 44) / 2);
  for (let i = 0; i < samples.length; i++) samples[i] = wav.readInt16LE(44 + 2 * i) / 32768;
  assert.ok(samples.length > 0.4 * 24000 && samples.length < 2 * 24000, file);
  lengths[file.slice(0, -4)] = samples.length / 24000;
  checkSamples(file, samples);
}

// 仅模拟 Web Audio 缓冲区和播放节点，声音使用实际的渲染代码。
const ctx = {
  sampleRate: 48000,
  createBuffer(numberOfChannels, length, sampleRate) {
    const channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
    return {
      numberOfChannels,
      length,
      sampleRate,
      duration: length / sampleRate,
      getChannelData: (i) => channels[i],
    };
  },
  createBufferSource() {
    return {
      playbackRate: {},
      connect() {},
      start(at) {
        this.started = at;
      },
    };
  },
};
assert.deepEqual(cuesFor('Tea', [0]).lines, [[2.71, 'yier-tea']]);
assert.deepEqual(cuesFor('Tea', [1]).lines, [[0, 'bubu-tea']]);
const effects = [
  'wood',
  'bell',
  'pop',
  'page',
  'rustle',
  'crunch',
  'tap',
  'step',
  'hug',
  'heart',
  'clink',
  'sip',
  'clap',
  'shutter',
  'water',
  'switch',
  'surprise',
  'twinkle',
  'yawn',
];
for (const tag of tags) {
  const cues = cuesFor(tag, [0, 1]);
  for (const [at, name] of cues.effects ?? []) {
    assert.ok(effects.includes(name) && at >= 0 && at < (durations[tag] ?? Infinity), tag);
  }
  let end = 0;
  for (const [offset, name] of cues.lines) {
    end = Math.max(offset, end ? end + dialogueGap : 0) + lengths[name];
  }
  // 招手为单人动作，散步的最后一句在回到地毯时响起。
  if (durations[tag] && tag !== 'Walk' && tag !== 'Wave') {
    assert.ok(end <= durations[tag], tag + ' dialogue outlasts the pose');
  }
}
for (const name of effects) {
  const { buffer, started } = playEffect(ctx, {}, name, 0.5);
  assert.equal(started, 0.5, name);
  assert.ok(buffer.duration > 0.05 && buffer.duration < 1, name);
  checkSamples(name, buffer.getChannelData(0));
  assert.equal(playEffect(ctx, {}, name, 1).buffer, buffer, name + ' should reuse its buffer');
}

function checkLoop(mode, track) {
  assert.ok(track.duration >= 8 && track.duration <= 120, mode);
  for (let i = 0; i < track.numberOfChannels; i++) {
    const channel = track.getChannelData(i);
    checkSamples(mode, channel);
    // 循环时允许尾音跨过首拍，但相邻采样之间不应突然跳变。
    const seam = Math.abs(channel[0] - channel[channel.length - 1]);
    assert.ok(seam < 0.03, mode + ' loop discontinuity ' + seam);
  }
  if (mode === 'dance') {
    const cycles = track.duration / durations.Dance;
    assert.ok(Math.abs(cycles - Math.round(cycles)) < 0.0001, 'Dance drifts on repeat');
  }
}
console.log('Audio checks passed (' + files.length + ' voices, ' + effects.length + ' effects)');
for (const mode of ['day', 'night', 'dance']) checkLoop(mode, renderMusic(ctx, mode));
console.log('Music loop checks passed');
