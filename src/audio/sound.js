import { cuesFor, dialogueGap } from './cues.js';
import { playEffect } from './effects.js';
import { createMusic } from './music.js';

const key = 'yier-bubu-live:sound';
const defaults = { muted: false, music: 0.48, voice: 0.8, effects: 0.64 };

// Same 70 ms RMS window and 19 ms lookahead as 12bb's broadcast director.
// decodeAudioData may resample the WAV to the device's output rate.
function voiceAt(samples, rate, time) {
  const center = Math.round((time + 0.019) * rate);
  const half = Math.round(0.035 * rate);
  const end = Math.min(samples.length, center + half);
  let power = 0;
  for (let i = Math.max(0, center - half); i < end; i++) power += samples[i] ** 2;
  return Math.max(0, Math.min(1, (Math.sqrt(power / (2 * half)) - 0.007) * 7.1));
}

function readSettings() {
  const settings = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (typeof saved?.muted === 'boolean') settings.muted = saved.muted;
    for (const name of ['music', 'voice', 'effects']) {
      if (Number.isFinite(saved?.[name])) settings[name] = Math.max(0, Math.min(1, saved[name]));
    }
  } catch {
    // Also usable when storage is disabled or a previous value was corrupted.
  }
  return settings;
}

export function createSound(notify) {
  const settings = readSettings();
  const buffers = new Map();
  const channels = {};
  const effectsByScope = new Map();
  let ctx, music, duck, speech;
  let night = false,
    dancing = false;
  let unavailable = false;

  function updateMusic() {
    if (!music) return;
    if (settings.muted || !settings.music) music.stop();
    else music.setMode(dancing ? 'dance' : night ? 'night' : 'day');
  }

  // Start the context within a user gesture, before any asynchronous work.
  function unlock() {
    if (unavailable || settings.muted || document.hidden) return;
    if (!ctx) {
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        ctx = new Audio();
        const master = ctx.createGain();
        master.gain.value = 0.78;
        master.connect(ctx.destination);
        for (const name of ['music', 'voice', 'effects']) {
          const channel = ctx.createGain();
          channel.gain.value = settings[name];
          channel.connect(master);
          channels[name] = channel;
        }
        duck = ctx.createGain();
        duck.connect(channels.music);
        music = createMusic(ctx, duck);
      } catch {
        unavailable = true;
        ctx = null;
        notify('当前浏览器无法播放声音。');
        return;
      }
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => notify('请再点一下页面开启声音。'));
    updateMusic();
  }

  function load(name) {
    if (!buffers.has(name)) {
      const url = (import.meta.env?.BASE_URL ?? '/') + 'voices/' + name + '.wav';
      const decoded = fetch(url)
        .then((response) => {
          if (!response.ok) throw new Error('Could not load ' + url);
          return response.arrayBuffer();
        })
        .then((data) => ctx.decodeAudioData(data))
        .catch(() => {
          buffers.delete(name); // Allow a retry when the asset is available again.
          return null;
        });
      buffers.set(name, decoded);
    }
    return buffers.get(name);
  }

  // Each batch owns its scheduled sources. Fade the active sound and cancel
  // every later cue too, including sounds scheduled during a return motion.
  function batch(output) {
    const bus = ctx.createGain();
    bus.connect(output);
    const sources = [];
    return {
      bus,
      sources,
      stop() {
        const now = ctx.currentTime;
        bus.gain.setTargetAtTime(0, now, 0.007);
        for (const source of sources) source.stop(now + 0.035);
      },
    };
  }

  function speechAt() {
    if (!speech || ctx.state !== 'running' || document.hidden || settings.muted || !settings.voice)
      return null;
    const now = ctx.currentTime;
    for (const line of speech.lines) {
      if (now < line.start || now >= line.end) continue;
      const time = now - line.start;
      return { index: line.index, open: voiceAt(line.samples, line.rate, time), time };
    }
    return null;
  }
  function stopSpeech() {
    if (!speech) return;
    speech.stop();
    speech = null;
    duck.gain.cancelScheduledValues(ctx.currentTime);
    duck.gain.setTargetAtTime(1, ctx.currentTime, 0.1);
  }
  async function speak(lines, start, scope) {
    stopSpeech();
    if (!settings.voice) return;
    const group = (speech = batch(channels.voice));
    group.scope = scope;
    group.lines = [];
    const pending = lines.map(([, name]) => load(name));
    let next = start;
    for (const [i, [offset, name]] of lines.entries()) {
      const buffer = await pending[i];
      if (speech !== group) return;
      if (!buffer) {
        notify('这句语音暂时无法播放，请稍后再试。');
        continue;
      }
      // A very slow download must not restart dialogue after the pose ends.
      const due = Math.max(start + offset, next);
      if (scope !== 'preview' && ctx.currentTime - due > 0.65) return;
      const at = Math.max(ctx.currentTime, due);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(group.bus);
      source.onended = () => source.disconnect();
      group.sources.push(source);
      duck.gain.setTargetAtTime(0.4, at, 0.025);
      duck.gain.setTargetAtTime(1, at + buffer.duration, 0.16);
      source.start(at);
      // Starting a source can detach earlier views of the audio buffer.
      // Keep one channel view per scheduled line, independent of the mix.
      group.lines.push({
        index: name.startsWith('yier-') ? 0 : 1,
        start: at,
        end: at + buffer.duration,
        rate: buffer.sampleRate,
        samples: buffer.getChannelData(0),
      });
      next = at + buffer.duration + dialogueGap;
    }
  }
  function stopEffects(scope) {
    effectsByScope.get(scope)?.stop();
    effectsByScope.delete(scope);
  }
  function stopAll() {
    stopSpeech();
    for (const scope of effectsByScope.keys()) stopEffects(scope);
  }
  function perform(tag, time, actors) {
    if (!ctx || settings.muted || document.hidden) return;
    const { lines, effects, scope = 'motion' } = cuesFor(tag, actors);
    const start =
      ctx.currentTime + (time == null ? 0 : Math.max(0, time - performance.now() / 1000));
    stopEffects(scope);
    speak(lines, start, scope);
    if (settings.effects && effects?.length) {
      const group = batch(channels.effects);
      effectsByScope.set(scope, group);
      for (const [offset, name] of effects) {
        group.sources.push(playEffect(ctx, group.bus, name, start + offset));
      }
    }
  }
  function effect(name) {
    if (ctx && !settings.muted && settings.effects && !document.hidden) {
      playEffect(ctx, channels.effects, name);
    }
  }
  function set(name, value) {
    settings[name] = value;
    try {
      localStorage.setItem(key, JSON.stringify(settings));
    } catch {
      // Changes still apply to this page.
    }
    if (settings.muted) stopAll();
    else if (!settings.voice) stopSpeech();
    if (!ctx) return unlock();
    for (const [id, node] of Object.entries(channels)) {
      node.gain.setTargetAtTime(settings.muted ? 0 : settings[id], ctx.currentTime, 0.012);
    }
    if (settings.muted) music.stop();
    else unlock();
  }
  function visibilityChanged() {
    if (!ctx) return;
    if (document.hidden) {
      stopAll();
      ctx.suspend().catch(() => {});
    } else unlock();
  }
  document.addEventListener('visibilitychange', visibilityChanged);
  for (const event of ['pointerup', 'keydown', 'click']) {
    document.addEventListener(event, unlock, true);
  }
  return {
    settings,
    set,
    perform,
    speechAt,
    effect,
    stop() {
      if (speech?.scope === 'motion') stopSpeech();
      stopEffects('motion');
    },
    preview(who) {
      if (ctx && !settings.muted) speak([[0, who + '-hello']], ctx.currentTime, 'preview');
    },
    setNight(value) {
      night = value;
      updateMusic();
      perform(night ? 'Night' : 'Day');
    },
    setDancing(value) {
      if (dancing === value) return;
      dancing = value;
      updateMusic();
    },
  };
}
