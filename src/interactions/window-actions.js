import { lerp, smoothstep, pi } from '../scene/shapes.js';

// Each pleat straightens under its own sliding ring. Tuck the cloth behind the
// pot first so a reversal at any point keeps the leaves clear of the hem.
function drawCurtains({ folds, ties }, amount) {
  const tuck = Math.min(1, amount * 2);
  for (const { top, hem, hook, x, z, s, i } of folds) {
    const center = lerp(x, s * (0.18 + 0.36 * i), amount);
    const depth = lerp(z, 0.245 + 0.012 * (i % 2), tuck);
    top.position.set(center, 0.38, depth);
    hem.position.set(center + 0.1 * s * (1 - amount), -0.768 + 0.045 * amount, depth);
    hook.position.x = center - s * 0.148 * (1 - amount);
    top.rotation.z = s * 0.19 * (1 - amount);
    hem.rotation.z = -s * 0.17 * (1 - amount);
    top.scale.set(1 + 0.94 * amount, 1 + 0.06 * amount, 1 - 0.59 * tuck);
    hem.scale.set(top.scale.x, 1 + 0.115 * amount, top.scale.z);
  }
  for (const { clip, band, s } of ties) {
    clip.position.x = s * (1.55 + 0.07 * amount);
    clip.position.z = 0.34 - 0.06 * tuck;
    band.scale.x = 1 - 0.68 * amount;
  }
}

function lightString({ cord, lamps, bulbs, glow }, { bind, effect, bears, reduced, say }) {
  const off = bulbs.clone();
  off.color.set(0xc9a682);
  off.emissiveIntensity = 0;
  let lit = true,
    origin = 0,
    changed;
  bind(cord, 'lights', '开关星星灯', (time, hit) => {
    lit = !lit;
    origin = hit ? cord.worldToLocal(hit.point.clone()).x : 0;
    changed = time;
    glow.visible = lit;
    effect('switch');
    bears.react('look', [0, 1]);
    say(lit ? '星星灯一颗一颗亮起来啦！' : '星星灯熄灭啦。');
  });
  return (time) => {
    if (changed === undefined) return;
    let settled = true;
    for (const { socket, bulb } of lamps) {
      const delay = Math.abs(socket.position.x - origin) * 0.095;
      const age = reduced ? 1 : time - changed - delay;
      if (age < 0.55) settled = false;
      if (age < 0) continue;
      bulb.material = lit ? bulbs : off;
      socket.rotation.z = age < 0.55 ? 0.47 * Math.sin(18 * age) * (1 - age / 0.55) : 0;
    }
    if (settled) changed = undefined;
  };
}

function fruitPicture({ frame, print }, { bind, effect, bears, reduced, say }) {
  const { berry, peach, love } = print;
  const size = love.scale.x;
  const gold = love.children[0].material.clone();
  gold.emissive.set(0xff8749);
  gold.emissiveIntensity = 0;
  for (const half of love.children) half.material = gold;
  const fruit = [berry, peach].map((item) => ({
    item,
    rest: item.position.clone(),
    tilt: item.rotation.z,
    start: -10,
  }));
  let swing = -10,
    beat = -10;
  bind(frame, 'frame', '摇摇水果画', (time) => {
    swing = beat = time;
    fruit[0].start = time;
    fruit[1].start = time + 0.18;
    effect('wood');
    bears.react('jump', [0, 1]);
    say('画里的水果也会跳舞！');
  });
  for (const [i, { item }] of fruit.entries()) {
    const name = i ? '蜜桃' : '草莓';
    bind(item, i ? 'peach-print' : 'berry-print', '摘颗' + name, (time) => {
      fruit[i].start = time;
      effect('pop');
      bears.react('taste', [i]);
      say(i ? '布布尝了一口，蜜桃软软的。' : '一二最喜欢酸酸甜甜的草莓！');
    });
  }
  bind(love, 'heart-print', '点亮爱心', (time) => {
    beat = time;
    effect('bell');
    bears.react('happy', [0, 1]);
    say('两颗心，扑通扑通。');
  });
  return (time) => {
    const sway = Math.max(0, time - swing);
    frame.rotation.z = reduced || sway >= 1.6 ? 0 : 0.115 * Math.sin(12 * sway) * (1 - sway / 1.6);
    const pulse = Math.max(0, time - beat);
    const light = pulse < 1.6 ? (reduced ? 1 : Math.sin((pulse * pi) / 0.8) ** 2) : 0;
    gold.emissiveIntensity = light * 1.7;
    love.scale.setScalar(size * (1 + light * (reduced ? 0.2 : 0.73)));
    for (const { item, rest, tilt, start } of fruit) {
      const u = Math.max(0, time - start) / 1.35;
      const lift = u >= 1 ? 0 : reduced ? 0.2 : 4 * u * (1 - u);
      // Round out the relief as it pops out of the picture, then settle back flat.
      item.position.set(rest.x * (1 + 0.28 * lift), rest.y + 0.18 * lift, rest.z + 0.54 * lift);
      item.scale.set(1 + lift * 0.14, 1 + lift * 0.14, 1 + lift * 2.5);
      item.rotation.z = tilt + (reduced ? 0 : lift * 0.42 * Math.sin(2 * pi * u));
    }
  };
}

export function windowActions(home, controls) {
  const { bind, say, effect, bears, setTime, isNight, reduced } = controls;
  const { win, curtains, seed, rain, sprout, clock, clockChimes } = home;
  let closed = false,
    amount = 0,
    from = 0,
    slide = 0;
  let water = -10,
    bloom = -10,
    ring = -10;
  bind(win, 'window', '切换昼夜', () => {
    setTime();
    bears.react(isNight() ? 'sleepy' : 'happy', [0, 1]);
  });
  bind(curtains, 'curtains', '开合窗帘', (time) => {
    closed = !closed;
    from = amount;
    slide = time;
    effect('rustle');
    bears.react(closed ? 'sleepy' : 'look', [0, 1]);
    say(closed ? '拉上窗帘，眯一会儿。' : isNight() ? '看看窗外的月亮！' : '让阳光照进来吧！');
  });
  bind(seed, 'seed', '浇窗台盆栽', (time) => {
    if (time - water >= 9) bloom = time;
    water = time;
    effect('water');
    bears.react('surprise', [0, 1]);
    say('窗台上开出一朵小粉花！');
  });
  bind(clock, 'clock', '听挂钟报时', (time) => {
    ring = time;
    effect('bell');
    bears.react('look', [0, 1]);
    say('现在是 ' + new Date().toLocaleTimeString('zh-CN') + '。');
  });
  const lights = lightString(home, controls);
  const picture = fruitPicture(home, controls);
  return (time) => {
    lights(time);
    picture(time);
    const target = Number(closed);
    if (amount !== target) {
      const duration = 0.78 * Math.abs(target - from);
      amount = reduced ? target : lerp(from, target, smoothstep(time - slide, 0, duration));
      drawCurtains(home, amount);
    }
    const age = Math.max(0, time - water);
    for (const [i, drop] of rain.entries()) {
      const fall = (age - i * 0.09) / 0.5;
      drop.visible = !reduced && fall >= 0 && fall < 1;
      if (drop.visible) drop.position.y = 2.4 - 1.93 * fall * fall;
    }
    const growth = reduced
      ? Number(age < 9)
      : smoothstep(Math.min(time - bloom - 0.37, 9 - age), 0, 0.86);
    sprout.visible = growth > 0;
    sprout.scale.setScalar(growth);
    sprout.rotation.z = reduced || age > 3 ? 0 : 0.17 * Math.sin(9 * age) * (1 - age / 3);
    const elapsed = Math.max(0, time - ring);
    clockChimes.visible = elapsed < 1.2;
    clock.rotation.z =
      reduced || !clockChimes.visible ? 0 : 0.14 * Math.sin(24 * elapsed) * (1 - elapsed / 1.2);
  };
}
