import { Vector3 } from 'three';
import { durations } from '../characters/code-actors.js';
import { pose } from '../characters/pure-motion.js';
import { placePair, teaService } from '../characters/pair-motion.js';
import { approachSofa, reactionLength, settleTime } from '../characters/responses.js';
import {
  group as g,
  pi,
  smoothstep,
  shadow,
  ball,
  heart,
  flower,
  honey,
  cream,
} from '../scene/shapes.js';

const $ = (id) => document.getElementById(id);
const now = () => performance.now() / 1000;
export function friends(home, say, actors, sound) {
  const { room, cups, leaves, needle } = home;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const spots = [g(room), g(room)];
  const shades = spots.map((a) => shadow(room, 0, 0.103, 0, 1.57, 1.22, 0.51));
  spots.forEach((a, i) => a.add(actors[i].root));
  const love = heart(room, -0.4, 2.595, 0.68, 0.311);
  for (const part of love.children) part.castShadow = false;
  const drops = Array.from({ length: 11 }, () =>
    ball(room, 0x55d4fb, 0, 0, 0, 0.047, 0.099, 0.047)
  );
  const flowers = [
    flower(leaves, 0.406, 0.995, 0.234, 0.139, honey),
    flower(leaves, -0.22, 0.797, 0.425, 0.136, cream),
  ];
  const moods = [null, null];
  const reactions = [null, null];
  const wave = [-99, -99];
  const serveTea = teaService(home);
  let sofaProgress = 0;
  let water = -99;
  let action = null;
  let returning = null;

  function showAction(tag) {
    const dancing = tag === 'Dance';
    $('walk').setAttribute('aria-pressed', String(tag === 'Walk'));
    $('dance').setAttribute('aria-pressed', String(dancing));
    $('dance').querySelector('span').textContent = dancing ? '休息' : '跳舞';
  }

  // Reuse the contact poses on the way out. Even on a rapid sequence of
  // clicks, cups reach their saucers and both bears let go before moving on.
  function resetMotion(keepMoods = false, standingUp = false) {
    const time = now();
    if (action && action.tag !== 'Dance' && !reduced) {
      const { tag, start, who } = action;
      const elapsed = time - start;
      const duration = durations[tag];
      // Skip the quiet middle of a nap, but always finish the descent.
      const remaining = Math.min(
        elapsed,
        duration - elapsed,
        tag === 'Sofa' ? settleTime : Infinity
      );
      if (remaining > 0) {
        const rate = standingUp ? 1.25 : tag === 'Tea' ? 4.2 : 3.6;
        returning = {
          tag,
          who,
          until: time + remaining / rate,
          rate,
          reverse: elapsed < duration / 2,
        };
      }
    }
    action = null;
    if (!keepMoods) moods.fill(null);
    reactions.fill(null);
    wave.fill(-99);
    showAction(null);
    return Math.max(time, returning?.until ?? 0);
  }
  function play(tag, who) {
    const start = resetMotion();
    action = { tag, start, who };
    sound?.perform(tag, start, who == null ? undefined : [who]);
    showAction(tag);
  }
  function hug() {
    if (action?.tag === 'Hug') return;
    play('Hug');
    say('抱一下，充满电！', { announceOnly: true });
  }
  function tea(index) {
    const who = index === 0 || index === 1 ? index : undefined;
    if (action?.tag === 'Tea' && action.who === who) return;
    play('Tea', who);
    say(who == null ? '一人一杯，饼干分着吃。' : who ? '布布喝一口热茶。' : '一二尝尝这杯茶。');
  }
  function rest() {
    if (action?.tag === 'Sofa') {
      resetMotion(false, true);
      sound?.stop();
      say('睡饱啦，起来玩吧！');
    } else {
      play('Sofa');
      say('窝进沙发，小睡一会儿。');
    }
  }
  function free(i, t, margin = 0) {
    if (returning || moods[i] || t - wave[i] < durations.Wave) return false;
    if (!action) return true;
    if (action.tag !== 'Sofa') return false;
    const elapsed = t - action.start;
    return elapsed >= settleTime && elapsed <= durations.Sofa - settleTime - margin;
  }
  function react(type, indices = [0, 1]) {
    if (!Object.hasOwn(reactionLength, type)) return;
    const start = now();
    for (const i of indices) {
      if (free(i, start)) reactions[i] = { type, start };
    }
  }
  function canSnack(index, margin = 1) {
    const t = now();
    const speaker = sound?.speechAt()?.index;
    return (index == null ? [0, 1] : [index]).every((i) => i !== speaker && free(i, t, margin));
  }
  function mouthAt(index, target = new Vector3()) {
    // The inner mouth patch is attached to the animated head, even when hidden.
    actors[index].roundMouth.children[1].getWorldPosition(target);
    return room.worldToLocal(target);
  }
  function greet(i) {
    if (action && action.tag !== 'Dance') resetMotion();
    moods[i] = null;
    reactions[i] = null;
    wave[i] = Math.max(now(), returning?.until ?? 0);
    sound?.perform('Wave', wave[i], [i]);
    say(i ? '你来啦，快进来坐！' : '给你留了块饼干！');
  }
  function emote(tag, who, repeat) {
    const selected = [0, 1].filter((i) => who === 'both' || String(i) === who);
    const duration = durations[tag];
    if (!duration || !selected.length) return false;
    const time = resetMotion(true);
    for (const i of selected) moods[i] = { tag, time, duration, repeat };
    sound?.perform(tag, time, selected);
    return true;
  }
  function waterPot() {
    water = now();
    sound?.perform('Water', water);
    say('看，小花都开啦！');
  }
  function dance() {
    if (action?.tag === 'Dance') {
      resetMotion();
      sound?.perform('Rest');
      say('歇一会儿吧。');
    } else {
      play('Dance');
      say('一起摇摇摆摆！');
    }
  }
  function walk() {
    if (action?.tag === 'Walk') {
      const start = resetMotion();
      sound?.perform('Home', start);
      say('我们回来啦！');
    } else {
      play('Walk');
      say('咱们去散散步吧！');
    }
  }
  function currentAction(t) {
    if (returning && t < returning.until) {
      const { tag, until, reverse, rate, who } = returning;
      const remaining = (until - t) * rate;
      return [tag, reverse ? remaining : durations[tag] - remaining, who];
    }
    returning = null;
    if (action) {
      const elapsed = Math.max(0, t - action.start);
      if (action.tag === 'Dance' || elapsed < durations[action.tag])
        return [action.tag, elapsed, action.who];
      action = null;
      showAction(null);
    }
    return ['Idle', 0];
  }
  function tick(t, az) {
    const q = t - water;
    const active = currentAction(t);
    const [name, elapsed, who] = active;
    const dancing = name === 'Dance';
    sound?.setDancing(dancing);
    const speech = sound?.speechAt();
    const trip = name === 'Walk';
    const walkTime = trip ? elapsed : 0;
    const homes = serveTea(name === 'Tea' ? elapsed : 0);
    const pair = placePair(spots, name === 'Hug' ? elapsed : 0, reduced);
    if (name === 'Sofa') pair.sofa = approachSofa(spots, home.sofa, elapsed, reduced);
    sofaProgress = pair.sofa?.progress ?? 0;
    const travel = trip
      ? (reduced ? 0.19 : 0.84) *
        (smoothstep(walkTime, 0, 2.43) - smoothstep(walkTime, 2.7, durations.Walk))
      : 0;
    const turn =
      trip && !reduced
        ? smoothstep(walkTime, 1.97, 2.89) - smoothstep(walkTime, 4.49, durations.Walk)
        : 0;
    love.visible = spots[0].visible && pair.hold > 0;
    love.scale.setScalar(pair.hold * (0.224 + 0.018 * Math.sin(7 * t)));
    love.position.set(-0.397, 3.372 + 0.035 * Math.sin(t * 4), 0.79);
    love.rotation.y = az;
    for (let i = 0; i < 2; i++) {
      const root = spots[i],
        a = t - wave[i];
      const mood = moods[i];
      if (mood && !mood.repeat && t - mood.time >= mood.duration) moods[i] = null;
      let [tag, sec] = active;
      if (who != null && who !== i) tag = 'Idle';
      if (!returning) {
        if (moods[i]) {
          tag = mood.tag;
          sec = Math.max(0, t - mood.time);
        } else if (a >= 0 && a < durations.Wave) {
          tag = 'Wave';
          sec = a;
        }
      }
      root.position.x -= 0.235 * travel;
      root.position.z += travel;
      root.rotation.y -= pi * turn;
      if (root.name !== tag) {
        root.name = tag;
        $('view').dataset[i ? 'right' : 'left'] = tag;
      }
      const response = reactions[i];
      if (response && (!free(i, t) || t - response.start >= reactionLength[response.type]))
        reactions[i] = null;
      if (root.userData.reaction !== reactions[i]?.type) {
        root.userData.reaction = reactions[i]?.type;
        $('view').dataset[i ? 'rightReaction' : 'leftReaction'] = reactions[i]?.type ?? '';
      }
      const line = speech?.index === i ? speech : null;
      const hop = pose(
        actors[i],
        tag,
        sec,
        t,
        reduced,
        pair,
        cups[i],
        homes[i],
        line,
        reactions[i]
      );
      const shade = shades[i];
      const seated = (pair.sofa?.seat ?? 0) > 0.55;
      shade.position.set(
        root.position.x,
        seated ? 0.916 : 0.103,
        root.position.z - (seated ? 0.29 : 0)
      );
      shade.scale.y = seated ? 0.6 : 1;
      shade.material.opacity = (0.51 - hop) * (1 - (pair.sofa?.spring ?? 0));
    }
    for (let [i, d] of drops.entries()) {
      let f = (q - i * 0.092) / 0.686;
      d.visible = !reduced && home.plant.visible && f >= 0 && f < 1;
      if (d.visible)
        d.position.set(
          3.35 + 0.41 * Math.sin(i * 7),
          2.78 - 1.58 * f * f,
          -0.57 + 0.42 * Math.cos(i * 7)
        );
    }
    leaves.rotation.z =
      !reduced && q < 2.91 ? 0.128 * Math.sin(11 * q) * Math.max(0, 1 - q / 2.91) : 0;
    for (let f of flowers) {
      const bloom = reduced ? Number(q < 9) : smoothstep(Math.min(q - 0.51, 9 - q), 0, 0.54);
      f.visible = bloom > 0;
      f.scale.setScalar(0.147 * bloom);
    }
    needle.position.x = 0.24 + (dancing && !reduced ? 0.142 * Math.sin(t * 5) : 0);
  }
  return {
    tick,
    spots,
    setVisible(visible) {
      for (const object of [...spots, ...shades]) object.visible = visible;
      if (!visible) love.visible = false;
    },
    hug,
    tea,
    rest,
    react,
    canSnack,
    mouthAt,
    get resting() {
      return action?.tag === 'Sofa';
    },
    get sofaProgress() {
      return sofaProgress;
    },
    dance,
    walk,
    greet,
    waterPot,
    emote,
    stopEmotes() {
      if (moods.some(Boolean)) sound?.stop();
      moods.fill(null);
    },
  };
}
