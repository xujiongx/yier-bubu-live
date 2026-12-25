import {
  group as g,
  pi,
  lerp,
  smoothstep,
  shadow,
  ball,
  heart,
  flower,
  honey,
  cream,
} from './shapes.js';

const $ = (id) => document.getElementById(id);
const now = () => performance.now() / 1000;
export function friends(home, say, actors) {
  const { room, cups, table, leaves, needle } = home;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const spots = [g(room), g(room)],
    custom = [null, null];
  const shades = spots.map((a) => shadow(room, 0, 0.103, 0, 1.57, 1.22, 0.51));
  spots.forEach((a, i) => a.add(actors[i]));
  const love = heart(room, -0.4, 2.595, 0.68, 0.311);
  const drops = Array.from({ length: 11 }, () =>
    ball(room, 0x55d4fb, 0, 0, 0, 0.047, 0.099, 0.047),
  );
  const flowers = [
    flower(leaves, 0.406, 0.995, 0.234, 0.139, honey),
    flower(leaves, -0.22, 0.797, 0.425, 0.136, cream),
  ];
  const moods = [null, null];
  let wave = [-99, -99],
    start = -99,
    drink = -99,
    water = -99,
    walking = -99,
    danceStart = -99,
    dancing = false,
    duo = false;
  function resetMotion(keepMoods = false) {
    if (!keepMoods) moods.fill(null);
    start = drink = walking = -99;
    $('walk').setAttribute('aria-pressed', 'false');
    wave.fill(-99);
    setDance(false);
  }
  function hug() {
    resetMotion();
    start = now();
    say(duo ? '今天也要在一起！' : '抱一下，充满电！');
  }
  function tea() {
    resetMotion();
    drink = now();
    say('一人一杯，饼干分着吃。');
  }
  function greet(i) {
    if (now() - drink < 4.5 || now() - start < 3.6 || now() - walking < 5.2) resetMotion();
    moods[i] = null;
    wave[i] = now();
    say(custom[i] ? '欢迎回家！' : i ? '一起喝杯茶吧。' : '给你留了块饼干！');
  }
  // Each resident can play a different expression. An imported model only
  // participates if it actually supplies a matching animation clip.
  function emote(tag, who, repeat) {
    const time = now();
    const selected = [0, 1].filter((i) => (duo ? i === 0 : who === 'both' || String(i) === who));
    const ready = selected.flatMap((i) => {
      const duration = (custom[i] || actors[i]).performer?.duration(tag);
      return duration ? [{ i, duration }] : [];
    });
    if (!ready.length) {
      say('这位住客没有这个动作，可在「角色」中恢复一二和布布。');
      return false;
    }
    resetMotion(true);
    for (const { i, duration } of ready) moods[i] = { tag, time, duration, repeat };
    if (ready.length < selected.length) say('只有一位住客有这个表情。');
    return true;
  }
  function waterPot() {
    water = now();
    say('花开啦！');
  }
  function setDance(on) {
    dancing = on;
    if (on) danceStart = now();
    $('dance').setAttribute('aria-pressed', String(on));
    $('dance').querySelector('span').textContent = on ? '休息' : '跳舞';
  }
  function dance() {
    const ready = !dancing;
    resetMotion();
    setDance(ready);
    say(ready ? '一起摇摇摆摆！' : '歇一会儿吧。');
  }
  function walk() {
    const active = walking >= 0;
    resetMotion();
    if (active) {
      say('回到地毯上啦。');
      return;
    }
    walking = now();
    $('walk').setAttribute('aria-pressed', 'true');
    say('在家里散散步吧！');
  }
  const homes = [
    [table.position.x - 0.315, 0.819, table.position.z + 0.109],
    [table.position.x + 0.158, 0.819, table.position.z - 0.316],
  ];
  function tick(t, az, el) {
    const age = t - start,
      close = smoothstep(Math.min(age, 3.6 - age), 0.01, 0.84),
      q = t - water;
    const teaTime = t - drink,
      edge = Math.min(teaTime, 4.5 - teaTime);
    const reach = smoothstep(edge, 0.13, 1.04),
      sip = smoothstep(edge, 1.12, 1.8);
    const walkTime = t - walking,
      danceTime = t - danceStart;
    if (walking >= 0 && walkTime >= 5.2) {
      walking = -99;
      $('walk').setAttribute('aria-pressed', 'false');
    }
    const trip = walking >= 0;
    const trail = smoothstep(walkTime, 0.44, 2.04) - smoothstep(walkTime, 3.1, 4.7);
    const pivot = smoothstep(walkTime, 2.04, 3.1);
    const easeIn = smoothstep(walkTime, 0, 0.44),
      easeOut = smoothstep(walkTime, 4.7, 5.2);
    const sway = dancing ? Math.sin((danceTime * pi) / 0.6) : 0;
    love.visible = close > 0.06;
    love.scale.setScalar(close * (0.306 + 0.029 * Math.sin(7 * t)));
    love.position.y = 2.618 + 0.098 * Math.sin(t * 4);
    love.rotation.y = az;
    for (let i = 0; i < 2; i++) {
      const root = spots[i],
        s = i ? 1 : -1,
        a = t - wave[i],
        pic = custom[i]?.userData.picture;
      const model = custom[i] || actors[i];
      const mood = moods[i];
      if (mood && !mood.repeat && t - mood.time >= mood.duration) moods[i] = null;
      const [tag, sec] = moods[i]
        ? [mood.tag, Math.max(0, t - mood.time)]
        : a >= 0 && a < 1.8
          ? ['Wave', a]
          : trip
            ? ['Walk', walkTime]
            : dancing
              ? ['Dance', danceTime]
              : age >= 0 && age < 3.6
                ? ['Hug', age]
                : teaTime >= 0 && teaTime < 4.5
                  ? ['Tea', teaTime]
                  : ['Idle', 0];
      const native = model.performer?.update(tag, sec, t + i * 1.6, t, reduced);
      if (root.name !== tag) {
        root.name = tag;
        $('view').dataset[i ? 'right' : 'left'] = tag;
      }
      const standing = duo ? -0.397 : -0.397 + s * 0.924;
      const travel = trip ? (reduced ? 0.24 : 1) * trail : 0;
      const turn = duo ? 0 : close;
      const greeting = tag === 'Wave' && !native ? Math.sin((a * pi) / 1.8) : 0;
      const fallback = native || reduced ? 0 : 1;
      const bob =
        fallback *
        (0.132 * greeting +
          0.087 * Math.abs(sway) +
          (trip ? 0.059 * Math.abs(Math.sin(7.85 * walkTime)) : 0));
      const hop = reduced ? 0 : 0.063 * close * (1 - close) * 4;
      root.visible = !duo || i === 0;
      shades[i].visible = root.visible;
      root.position.set(
        standing - s * turn * 0.33 + 0.099 * sway * fallback + (duo ? 0 : s * 0.091 * travel),
        0.101 + bob + hop,
        0.669 - s * 0.173 * turn + 0.91 * travel,
      );
      let yaw = duo ? 0.409 : lerp(0.371 - s * 0.076, 0.269 - s * 1.425, turn);
      if (trip && !reduced) {
        const facing = (duo ? 0 : s * 0.1) - s * pi * pivot;
        yaw = lerp(lerp(yaw, facing, easeIn), yaw - s * 2 * pi, easeOut);
      }
      root.rotation.order = 'YXZ';
      root.rotation.y = pic ? az : yaw;
      root.rotation.z =
        s * 0.021 * close + 0.073 * Math.sin(10 * a) * greeting + sway * 0.132 * fallback;
      root.rotation.x = pic ? -el * 0.57 : 0;
      shades[i].position.x = root.position.x;
      shades[i].position.z = root.position.z;
      shades[i].scale.x = duo ? 1.7 : 1;
      const cup = cups[i],
        loc = homes[i];
      const dx = duo ? s * 0.5 : Math.sin(root.rotation.y) * 0.574;
      cup.position.set(
        lerp(loc[0], root.position.x + dx, reach),
        lerp(loc[1], 0.855 + 0.196 * sip, reach) + 1.19 * Math.sin(reach * pi),
        lerp(loc[2], root.position.z + (duo ? 0.62 : Math.cos(root.rotation.y) * 0.62), reach) +
          0.55 * Math.sin(reach * pi),
      );
      cup.rotation.order = 'YXZ';
      cup.rotation.y = (i ? 0 : pi) + root.rotation.y * reach;
      cup.rotation.x = (i ? -1 : 1) * 0.223 * sip;
    }
    for (let [i, d] of drops.entries()) {
      let f = (q - i * 0.092) / 0.686;
      d.visible = f >= 0 && f < 1;
      if (d.visible)
        d.position.set(
          3.35 + 0.41 * Math.sin(i * 7),
          2.78 - 1.58 * f * f,
          -0.57 + 0.42 * Math.cos(i * 7),
        );
    }
    leaves.rotation.z = q < 2.91 ? 0.128 * Math.sin(11 * q) * Math.max(0, 1 - q / 2.91) : 0;
    for (let f of flowers) {
      f.visible = q < 9;
      f.scale.setScalar(0.147 * smoothstep(Math.min(q - 0.51, 9 - q), 0, 0.54));
    }
    needle.position.x = 0.24 + (dancing ? 0.142 * Math.sin(t * 5) : 0);
  }
  function dispose(a) {
    if (!a) return;
    a.performer?.dispose();
    a.removeFromParent();
    a.traverse((o) => {
      o.geometry?.dispose();
      if (o.material)
        for (const m of [].concat(o.material)) {
          for (let v of Object.values(m))
            if (v?.isTexture) {
              v.image?.close?.();
              v.dispose();
            }
          m.dispose();
        }
    });
  }
  function swap() {
    if (duo || !custom.every(Boolean)) return;
    resetMotion();
    custom.reverse();
    custom.forEach((asset, i) => spots[i].add(asset));
  }
  function clean(i) {
    if (!custom[i]) return;
    dispose(custom[i]);
    custom[i] = null;
    spots[i].add(actors[i]);
  }
  function replace(slot, asset) {
    resetMotion();
    if (duo || slot === 2 || !asset) {
      clean(0);
      clean(1);
    }
    duo = slot === 2 && !!asset;
    if (asset) {
      const i = slot % 2;
      clean(i);
      actors[i].removeFromParent();
      custom[i] = asset;
      spots[i].add(asset);
    }
    $('tip').textContent = custom.some(Boolean)
      ? '拖动环顾，点一点住客和家具'
      : '拖动环顾，点一点一二和布布';
  }
  return {
    tick,
    spots,
    hug,
    tea,
    dance,
    walk,
    greet,
    waterPot,
    emote,
    stopEmotes: () => moods.fill(null),
    isDuo: () => duo,
    replace,
    swap,
    dispose,
    getAsset: (slot) => (duo === (slot === 2) ? custom[slot % 2] : null),
  };
}
