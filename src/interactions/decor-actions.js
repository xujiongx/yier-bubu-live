import { Color } from 'three';
import {
  group,
  pi,
  lerp,
  smoothstep,
  box,
  ball,
  heart,
  flower,
  honey,
  cream,
  mint,
  leaf,
  coral,
  wood,
} from '../scene/shapes.js';

// Reversible travel. Changing direction mid-animation keeps the current pose.
function toggle(reduced, seconds) {
  let from = 0,
    time = 0;
  return {
    open: false,
    at(t) {
      const goal = Number(this.open);
      if (reduced || goal === from) return goal;
      return lerp(from, goal, Math.min(1, Math.max(0, t - time) / seconds / Math.abs(goal - from)));
    },
    set(t, next = !this.open) {
      from = this.at(t);
      this.open = next;
      time = t;
    },
  };
}

function cabinetDoors({ cabinet, doors }, { bind, say, effect, bears, reduced }) {
  const motion = doors.map(() => toggle(reduced, 1.12));
  const bounce = [-10, -10];
  bind(cabinet, 'cabinet', '开合小木柜', (t) => {
    const open = !motion.every((m) => m.open);
    motion.forEach((m) => m.set(t, open));
    effect('wood');
    bears.react(open ? 'surprise' : 'happy');
    say(open ? '小鸡和爱心，原来躲在这里！' : '把玩具收好啦。');
  });
  doors.forEach(({ hinge, tray }, i) => {
    const m = motion[i];
    bind(hinge, i ? 'door-right' : 'door-left', i ? '开合右柜门' : '开合左柜门', (t) => {
      m.set(t);
      effect('wood');
      bears.react('look', [i]);
      say(m.open ? (i ? '布布藏了一份礼物！' : '一二找到了弹簧小鸡！') : '轻轻关好柜门。');
    });
    bind(tray, i ? 'gift' : 'chick', i ? '弹弹爱心' : '逗逗小鸡', (t) => {
      bounce[i] = t + (reduced ? 0 : (1 - m.at(t)) * 1.12);
      m.set(t, true);
      effect(i ? 'bell' : 'pop');
      bears.react(i ? 'happy' : 'jump');
      say(i ? '送你一颗会跳的心！' : '叽叽，和小鸡一起跳！');
    });
  });
  return (t) => {
    doors.forEach(({ hinge, tray, side, toy, spring, base }, i) => {
      const p = motion[i].at(t);
      // Clear the door, extend the drawer, then release the spring beyond the top.
      hinge.rotation.y = side * 1.6 * smoothstep(p, 0, 0.42);
      tray.position.z = 0.036 + 0.678 * smoothstep(p, 0.42, 0.7);
      const rise = smoothstep(p, 0.7, 1);
      const age = Math.max(0, t - bounce[i]);
      const wiggle = age < 1.45 && !reduced ? Math.sin(15 * age) * (1 - age / 1.45) : 0;
      // Lean in after clearing the books so both surprises peek past the
      // foreground leaves and the bears, even from the initial camera angle.
      const length = rise * ((i ? 1.28 : 1.44) + 0.21 * wiggle);
      const lean = -side * 0.48 * smoothstep(rise, 0.55, 1);
      spring.visible = length > 0;
      spring.rotation.z = -Math.atan2(lean, length);
      spring.scale.y = Math.hypot(length, lean);
      toy.position.x = lean;
      toy.position.y = base + length - (i ? 0.14 * (1 - rise) : 0);
      toy.rotation.z = 0.34 * wiggle * rise;
      toy.scale.setScalar(1 + (age < 1.45 && reduced ? 0.21 * rise : 0));
    });
  };
}

const stories = [
  ['森林', '一二把一片树叶当作了伞。'],
  ['小溪', '布布的纸船绕过了石头。'],
  ['蜂蜜', '还剩一勺甜，留给你。'],
  ['红莓', '在叶子底下找到一颗小红莓。'],
  ['云朵', '云朵睡着了，飘成了枕头。'],
  ['海浪', '浪花把贝壳送到脚边。'],
  ['晚霞', '晚霞把两张小脸映红了。'],
  ['桃子', '一人一半，桃核种在院子里。'],
  ['晨光', '阳光先亲醒了布布。'],
  ['薄荷', '风一吹，整间小屋都凉快了。'],
  ['花园', '蝴蝶停在一二的裙摆上。'],
  ['橘子', '布布剥出了一轮小太阳。'],
];

// Just one spread is in use at a time. Scale these illustrations to the selected cover.
function illustrations() {
  const pages = group();
  const picture = group(pages);
  const print = group(pages);
  const flip = group(pages);
  const art = group(picture, 0, 0.55, -0.5);
  art.rotation.y = pi / 2;
  const motifs = stories.map(() => group(art));
  box(motifs[0], wood, 0, -0.13, 0, 0.073, 0.42, 0.008, 0);
  ball(motifs[0], leaf, 0, 0.096, 0.019, 0.251, 0.246, 0.015);
  for (const s of [-1, 0, 1]) {
    ball(motifs[1], mint, s * 0.103, 0.19 * s, 0, 0.247, 0.066, 0.012);
    ball(motifs[4], 0x79bede, s * 0.17, 0, 0, 0.168, s ? 0.13 : 0.21, 0.012);
    ball(motifs[5], 0x3a98c6, s * 0.188, 0, 0, 0.137, 0.185, 0.021).rotation.z = -0.39;
    ball(motifs[9], leaf, s * 0.15, s ? -0.038 : 0.073, 0, 0.102, 0.221, 0.025).rotation.z =
      -s * 0.8;
  }
  box(motifs[2], honey, 0, -0.052, 0, 0.42, 0.41, 0.021);
  box(motifs[2], wood, 0, 0.203, 0, 0.459, 0.102, 0.021);
  heart(motifs[2], 0, -0.064, 0.027, 0.101);
  for (const [i, color] of [
    [3, 0xf44253],
    [7, 0xff9289],
    [11, 0xff9012],
  ]) {
    if (i === 7) heart(motifs[i], 0, 0, 0, 0.295, color);
    else ball(motifs[i], color, 0, -0.036, 0, 0.252, 0.253, 0.045);
    ball(motifs[i], leaf, 0.092, 0.22, 0.031, 0.14, 0.055, 0.018).rotation.z = 0.37;
  }
  for (const i of [6, 8]) {
    ball(motifs[i], i === 6 ? coral : honey, 0, i === 6 ? -0.016 : 0.122, 0, 0.19, 0.19, 0.028);
    ball(motifs[i], mint, 0, -0.16, 0.05, 0.32, 0.087, 0.02);
  }
  flower(motifs[10], 0, 0, 0, 0.31, coral);
  for (let j = 0; j < 4; j++)
    box(
      print,
      j ? mint : honey,
      0,
      0.71 - 0.145 * j,
      -0.49,
      0.009,
      0.057,
      j === 3 ? 0.38 : 0.63,
      0
    );
  box(flip, 0xfff9e2, 0, 0.5, -0.49, 0.004, 0.91, 0.89, 0);
  const text = print.clone();
  text.position.x = -0.009;
  flip.add(text);
  const mark = heart(flip, 0.008, 0.5, -0.48, 0.161);
  mark.rotation.y = pi / 2;
  mark.scale.z = 0.011;
  return { pages, picture, print, flip, motifs };
}

function library(
  { cabinet, shelf, books, bookStand, orange },
  { bind, say, effect, bears, reduced }
) {
  const { pages, picture, print, flip, motifs } = illustrations();
  const items = books.map((book, i) => ({
    ...book,
    i,
    rest: book.root.position.clone(),
    tilt: book.root.rotation.z,
    offset: cabinet.position.clone().sub(book.root.parent.position),
  }));
  const fruitY = orange.position.y;
  let current, next, start, end, queuedAt;
  for (const book of items) {
    const [name, line] = stories[book.i];
    const title = '《' + name + '》';
    bind(book.root, 'book-' + (book.i + 1), '翻阅' + title, (t) => {
      update(t);
      next = current === book ? null : book;
      // Only one book can occupy the stand. Return this one on the reverse path.
      if (current) end = Math.min(end, t + (reduced ? 0 : Math.min(1, t - start)));
      queuedAt = current ? end : t;
      effect('page');
      bears.react('look');
      say(next ? title + line : '把' + title + '放回原处。');
    });
  }
  function place(book, edge, elapsed) {
    const { root, halves, rest, offset, tilt, w, h, d, i } = book;
    const stacked = tilt === pi / 2;
    const pull = smoothstep(edge, 0, 0.21);
    const move = smoothstep(edge, 0.21, 0.43);
    const rotate = smoothstep(edge, 0.43, 0.67);
    const high = root.parent === shelf;
    const settle = smoothstep(edge, high ? 0.46 : stacked ? 0.26 : 0.65, 0.76);
    const open = 1.32 * smoothstep(edge, 0.76, 1);
    const yaw = pi * rotate;
    const roll = tilt * (1 - (high ? smoothstep(edge, 0.24, 0.46) : rotate));
    root.rotation.set(0, yaw, roll, 'YXZ');
    // Extract straight out before crossing the neighboring spines. Center a
    // horizontal book on its spine while it turns upright above the stand.
    root.position.x = lerp(
      rest.x,
      offset.x - 0.066 + 0.5 * h * Math.sin(roll) * Math.cos(yaw),
      move
    );
    root.position.y = lerp(stacked ? rest.y : lerp(rest.y, 0.92, move), offset.y + 0.819, settle);
    // The high volumes turn upright above the toys, then come down between them.
    root.position.z = lerp(rest.z, offset.z + 0.975, pull);
    bookStand.position.z = 0.02 + 0.768 * smoothstep(edge, 0.43, 0.65);
    if (stacked) {
      // Close up the stack, including the orange, when a lower volume slides out.
      const shift = w * smoothstep(edge, 0.21, 0.31);
      for (const other of items) {
        if (other.i > i && other.root.parent === root.parent)
          other.root.position.y = other.rest.y - shift;
      }
      if (root.parent === shelf) orange.position.y = fruitY - shift;
    }
    halves[0].rotation.y = picture.rotation.y = open;
    halves[1].rotation.y = print.rotation.y = -open;
    book.spine.scale.x = Math.cos(open);
    pages.visible = open > 0.02;
    pages.position.z = d / 2;
    pages.scale.set(d, h, d);
    picture.scale.y = d / h;
    picture.position.y = 0.55 * (1 - d / h);
    const turn = smoothstep(elapsed, 1.41, 2.09);
    flip.visible = !reduced && turn > 0 && turn < 1;
    flip.rotation.y = open * (2 * turn - 1);
  }
  function update(t) {
    if (current && t >= end) {
      place(current, 0, 0);
      pages.removeFromParent();
      current = null;
    }
    if (!current && next) {
      current = next;
      next = null;
      start = queuedAt;
      end = start + (reduced ? 2.6 : 3.75);
      if (t >= end) {
        current = null;
        return;
      }
      motifs.forEach((motif, i) => (motif.visible = i === current.i));
      current.root.add(pages);
    }
    if (current) place(current, reduced ? 1 : Math.min(t - start, end - t), t - start);
  }
  return update;
}

function gallery(home, { bind, say, effect, bears, reduced }) {
  const {
    shelf,
    windChimes,
    bells,
    orange,
    art,
    skyPrint,
    sunset,
    moonrise,
    stars,
    vase,
    glaze,
    stems,
  } = home;
  const display = toggle(reduced, 0.38);
  const evening = toggle(reduced, 1.05);
  const dayColor = new Color(cream),
    nightColor = new Color(0x485393);
  const fruitX = orange.position.x;
  const colors = [0x55b6aa, 0xfb8a93, 0xffb530, 0x9b89df];
  let ring = -10,
    roll = -10,
    tint = 0;
  const waves = [-10, -10, -10];
  bind(shelf, 'shelf', '收放风铃', (t) => {
    display.set(t);
    ring = t;
    effect(display.open ? 'bell' : 'wood');
    bears.react('look');
    say(display.open ? '架子下面还藏着一串风铃！' : '风铃收好啦。');
  });
  bind(windChimes, 'chimes', '摇摇风铃', (t) => {
    display.set(t, true);
    ring = t;
    effect('bell');
    bears.react('happy');
    say('叮铃铃，小风铃唱起来了。');
  });
  bind(orange, 'orange', '滚滚橘子', (t) => {
    roll = t;
    effect('pop');
    bears.react('taste', [1]);
    say('一颗圆滚滚的小橘子。');
  });
  bind(art, 'art', '切换画中昼夜', (t) => {
    evening.set(t);
    effect('bell');
    bears.react(evening.open ? 'sleepy' : 'happy');
    say(evening.open ? '山那边，月亮升起来了。' : '太阳从小山后面冒出来啦。');
  });
  bind(vase, 'vase', '换花瓶颜色', (t) => {
    tint = (tint + 1) % colors.length;
    glaze.color.set(colors[tint]);
    waves.fill(t);
    effect('clink');
    bears.react('happy', [0]);
    say('给小花换了' + ['薄荷绿', '蜜桃粉', '蜂蜜黄', '香芋紫'][tint] + '的花瓶。');
  });
  stems.forEach(({ stem }, i) => {
    bind(stem, 'flower-' + (i + 1), '轻碰' + ['小黄花', '小白花', '小红花'][i], (t) => {
      waves[i] = t;
      effect('rustle');
      bears.react('happy', [i % 2]);
      say('小花摇摇头，跟你打招呼。');
    });
  });
  return (t) => {
    const hang = display.at(t);
    windChimes.visible = hang > 0;
    windChimes.scale.y = smoothstep(hang, 0, 1);
    const age = Math.max(0, t - ring);
    bells.forEach((bell, i) => {
      bell.rotation.z =
        reduced || age > 2 ? 0 : 0.55 * Math.sin(15 * age + i * 0.26) * (1 - age / 2);
    });
    const u = Math.max(0, t - roll) / 1.68;
    const travel = u >= 1 ? 0 : reduced ? 0.046 : Math.sin(4 * pi * u) * 0.109 * (1 - u);
    orange.position.x = fruitX + travel;
    orange.rotation.z = -travel / 0.158;
    const night = smoothstep(evening.at(t), 0, 1);
    skyPrint.color.lerpColors(dayColor, nightColor, night);
    sunset.visible = night < 0.6;
    sunset.position.y = 0.144 - 0.347 * smoothstep(night, 0, 0.6);
    sunset.scale.setScalar(1 - smoothstep(night, 0.18, 0.6));
    stars.visible = moonrise.visible = night > 0.4;
    moonrise.position.y = 0.144 - 0.347 * (1 - smoothstep(night, 0.4, 1));
    moonrise.scale.setScalar(smoothstep(night, 0.4, 0.85));
    stems.forEach(({ stem, bloom }, i) => {
      const phase = Math.max(0, t - waves[i]) / 1.45;
      const pulse = phase >= 1 ? 0 : reduced ? 0.45 : Math.sin(pi * phase);
      stem.rotation.z = reduced ? 0 : 0.24 * Math.sin(phase * 7 * pi) * pulse;
      bloom.rotation.z = 0.86 * pulse;
      bloom.scale.setScalar(0.123 + 0.054 * pulse);
    });
  };
}

export function decorActions(home, controls) {
  const { lamp, pull, string, tassel, radio, knobs } = home;
  const { bind, effect, bears, toggleLight, reduced } = controls;
  const doors = cabinetDoors(home, controls);
  const read = library(home, controls);
  const shelf = gallery(home, controls);
  let switched = -10,
    tuned = -10;
  bind(lamp, 'lamp', '开关台灯', (t) => {
    switched = t;
    toggleLight();
    bears.react('look', [1]);
  });
  bind(radio, 'radio', '跳舞或休息', (t) => {
    tuned = t;
    effect('switch');
    bears.dance();
  });
  return (t) => {
    doors(t);
    read(t);
    shelf(t);
    const age = Math.max(0, t - switched);
    const extra = reduced || age > 0.46 ? 0 : 0.088 * Math.sin((age / 0.46) * pi);
    string.scale.y = 1 + extra / 0.272;
    string.position.y = -(0.272 + extra) / 2;
    tassel.position.y = -0.272 - extra;
    pull.rotation.z = reduced || age > 1.5 ? 0 : 0.27 * Math.sin(16 * age) * (1 - age / 1.5);
    const dial = Math.max(0, t - tuned);
    knobs[0].rotation.z = knobs[1].rotation.z =
      reduced || dial >= 0.8 ? 0 : -2.36 * Math.sin((pi * dial) / 0.8);
  };
}
