import { Color, MeshBasicMaterial } from 'three';
import { ball, group, lerp, smoothstep, clamp, pi } from '../scene/shapes.js';

function sofaActions({ sofa, arms, pillows }, { bind, say, effect, bears, reduced }) {
  bind(sofa, 'sofa', '沙发小憩', () => bears.rest());
  const cushions = pillows.map((item, i) => {
    const state = { item, origin: item.position.clone(), tilt: item.rotation.clone(), start: -5 };
    state.toss = (time) => {
      state.start = time;
      effect('rustle');
      bears.react('surprise', [i]);
      say(i ? '蜜桃抱枕也会蹦蹦跳！' : '草莓抱枕，弹起来！');
    };
    bind(item, i ? 'peach' : 'berry', i ? '抛起蜜桃抱枕' : '抛起草莓抱枕', (time) => {
      if (bears.resting) bears.rest();
      if (bears.sofaProgress > 0) state.start = null;
      else state.toss(time);
    });
    return state;
  });
  return (time) => {
    const sit = bears.sofaProgress;
    for (const [i, state] of cushions.entries()) {
      // A cushion stays tucked away until both residents have cleared the sofa.
      if (state.start === null && !sit) state.toss(time);
      const { item, origin, tilt, start } = state;
      const arm = arms[i];
      arm.scale.y = 1 - 0.4 * sit;
      arm.position.y = 0.82 - 0.172 * sit;
      const u = start === null ? 0 : clamp((time - start) / 1.38, 0, 1);
      const bounce = u < 0.72 ? u / 0.72 : (u - 0.72) / 0.28;
      const lift = 4 * bounce * (1 - bounce) * (u < 0.72 ? 1 : 0.14);
      const height = reduced ? 0 : lift * (1 - sit);
      // The plush compresses into the backrest before the residents sit down.
      item.position.set(
        origin.x,
        origin.y - 0.03 * sit + 1.48 * height,
        lerp(origin.z, -0.135, sit) + 0.26 * height
      );
      const squeeze = (reduced ? 0.16 : 0.08) * lift;
      item.scale.set(1 + squeeze, 1 - squeeze, 1 - 0.72 * sit);
      item.rotation.set(
        tilt.x * (1 - sit),
        tilt.y * (1 - sit),
        tilt.z + (i ? 1 : -1) * height * Math.sin(2 * pi * u)
      );
    }
  };
}

// Only the furniture materials being recolored are independent of the shared shape cache.
function finishes(
  { wallpaper, wallColors, trim, rug, weave },
  { bind, say, effect, bears, reduced }
) {
  const transitions = [];
  function palette(node, id, label, materials, colors, names, sound) {
    const base = materials.map((m) => m.color.clone());
    const targets = [base, ...colors.map((set) => set.map((hex) => new Color(hex)))];
    const previous = base.map((color) => color.clone());
    let current = 0,
      start = null;
    bind(node, id, label, (time) => {
      materials.forEach((m, i) => previous[i].copy(m.color));
      current = (current + 1) % targets.length;
      start = time;
      effect(sound);
      bears.react(node === rug ? 'jump' : 'look');
      say(names[current]);
    });
    transitions.push((time) => {
      if (start == null) return;
      const f = reduced ? 1 : smoothstep(time - start, 0, 0.52);
      materials.forEach((m, i) => {
        if (f === 1) m.color.copy(targets[current][i]);
        else m.color.lerpColors(previous[i], targets[current][i], f);
      });
      if (f === 1) start = null;
    });
  }
  palette(
    wallpaper,
    'wallpaper',
    '换墙纸',
    wallColors,
    [
      [0xc4e5e8, 0xffe2cc, 0xa3d2d5],
      [0xffdbdc, 0xd8d4fa, 0xffbdc4],
    ],
    ['奶油条纹墙纸', '薄荷蓝墙纸', '樱花粉墙纸'],
    'page'
  );
  const timber = new Map();
  for (const part of trim.children) {
    const m = part.material;
    if (!timber.has(m)) timber.set(m, m.clone());
    part.material = timber.get(m);
  }
  const woodTints = [0xb56442, 0xffd688].map((color) =>
    [...timber.keys()].map((m) => m.color.clone().lerp(new Color(color), 0.38))
  );
  palette(
    trim,
    'trim',
    '换木饰面',
    [...timber.values()],
    woodTints,
    ['原木色', '樱桃木色', '蜂蜜木色'],
    'wood'
  );
  weave.material = weave.material.clone();
  palette(
    rug,
    'rug',
    '换地毯',
    [weave.material],
    [[0x87c7bd], [0xc5b2e8], [0xffcb64]],
    ['蜜桃色的软地毯！', '小青蛙，跳进池塘！', '跳上紫色的云！', '像踩在阳光上！'],
    'pop'
  );
  return (time) => transitions.forEach((update) => update(time));
}

function footprints({ floor, rug }, { bind, effect, reduced, bears }) {
  const prints = Array.from({ length: 6 }, () => {
    const stamp = group(floor);
    const ink = new MeshBasicMaterial({ color: 0xc05e3d, transparent: true, depthWrite: false });
    ball(stamp, ink, 0, 0, 0.042, 0.115, 0.006, 0.082);
    for (const s of [-1, 0, 1])
      ball(stamp, ink, s * 0.096, 0, -0.088 + 0.034 * s * s, 0.039, 0.005, 0.05);
    stamp.children.forEach((part) => (part.castShadow = false));
    stamp.visible = false;
    return { stamp, ink };
  });
  let start = null;
  bind(floor, 'floor', '踩出小脚印', (time, hit) => {
    const { x, z } = hit?.point ?? { x: -2.7, z: 2.55 };
    const toRight = x < 0 ? 1 : -1;
    start = time;
    effect('step');
    bears.react('look');
    for (const [i, { stamp }] of prints.entries()) {
      const px = clamp(x, -3.57, 3.67) + 0.39 * i * toRight;
      const pz = clamp(z, -2.64, 2.66) + (i % 2 ? 0.116 : -0.116);
      const r = Math.hypot(px - rug.position.x, (pz - rug.position.z) / rug.scale.z);
      stamp.rotation.y = (-toRight * pi) / 2;
      stamp.position.set(px, r < 2.19 ? 0.106 : r < 2.52 ? 0.079 : 0.006, pz);
    }
  });
  return (time) => {
    if (start === null) return;
    for (const [i, { stamp, ink }] of prints.entries()) {
      const age = time - start - (reduced ? 0 : 0.13 * i);
      stamp.visible = age >= 0 && age < 1.86;
      ink.opacity = 0.68 * (1 - smoothstep(age, 0.91, 1.86));
    }
    if (time - start >= 2.54) start = null;
  };
}

export function livingRoom(home, controls) {
  const { bind, bears } = controls;
  bears.spots.forEach((spot, i) => bind(spot, i ? 'bubu' : 'yier', '打招呼', () => bears.greet(i)));
  bind(home.plant, 'plant', '给绿植浇水', () => {
    bears.waterPot();
    bears.react('happy');
  });
  const updates = [sofaActions, finishes, footprints].map((setup) => setup(home, controls));
  return (time) => updates.forEach((update) => update(time));
}
