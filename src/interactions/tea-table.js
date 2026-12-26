import { Vector3 } from 'three';
import { ball, clamp, group, pi, smoothstep, line } from '../scene/shapes.js';

function snacks({ room, cookie, biscuits }, { bind, say, effect, bears, reduced }) {
  const bite = biscuits[0].clone();
  const crumbs = group(cookie);
  cookie.add(bite);
  for (let i = 0; i < 8; i++) ball(crumbs, i % 2 ? 0xfaae54 : 0x985126, 0, 0, 0, 0.026);
  // These are visual effects, not extra servings or an obstruction to picking the bears.
  for (const part of [bite, crumbs]) {
    part.visible = false;
    part.traverse((child) => {
      if (child.isMesh) child.raycast = () => {};
    });
  }
  const start = new Vector3(),
    lip = new Vector3();
  let count = biscuits.length,
    turn = 0,
    flight,
    refill,
    crumble;
  bind(cookie, 'cookie', '分饼干', (time) => {
    if (flight || refill != null) return;
    if (!count) {
      refill = time;
      count = biscuits.length;
      say('新烤的饼干来啦！');
      effect('clink');
      return;
    }
    const index = bears.canSnack(turn) ? turn : 1 - turn;
    if (!bears.canSnack(index)) {
      say('等手里的事忙完，再来吃饼干吧！');
      effect('clink');
      return;
    }
    const piece = biscuits[--count];
    start.copy(piece.position);
    piece.visible = false;
    flight = { time, index, piece, reacting: false };
    effect('pop');
    say((index ? '布布' : '一二') + '，尝尝饼干！' + (count ? '' : '点空盘再装一盘。'));
  });
  return (time) => {
    if (refill != null) {
      const elapsed = time - refill;
      for (const [i, item] of biscuits.entries()) {
        const amount = reduced ? 1 : smoothstep(elapsed - 0.11 * i, 0, 0.24);
        item.visible = amount > 0;
        item.scale.setScalar(amount);
      }
      if (elapsed > 0.47 || reduced) refill = null;
    }
    if (flight) {
      const { index, piece } = flight;
      const age = time - flight.time;
      const duration = reduced ? 0.29 : 0.69;
      if (!bears.canSnack(index, 0)) {
        // An interrupted delivery goes back on the plate, never through a cup or a turning head.
        piece.visible = true;
        count++;
        flight = null;
        bite.visible = false;
        return;
      }
      if (!flight.reacting && age >= duration - 0.25) {
        bears.react('taste', [index]);
        flight.reacting = true;
      }
      cookie.worldToLocal(room.localToWorld(bears.mouthAt(index, lip)));
      const p = reduced ? 1 : smoothstep(age, 0, duration);
      bite.position.lerpVectors(start, lip, p);
      bite.position.z += 0.087 * p + (index ? 0.46 : 0.97) * Math.sin(pi * p);
      bite.position.y += 0.24 * Math.sin(pi * p);
      bite.rotation.x = p * pi * 0.43;
      bite.rotation.y = p * bears.spots[index].rotation.y;
      bite.scale.setScalar(1 - smoothstep(age, duration - 0.07, duration + 0.16));
      bite.visible = true;
      if (age >= duration + 0.1) {
        bite.visible = false;
        turn = 1 - index;
        flight = null;
        if (age < duration + 0.5) {
          effect('crunch');
          crumble = time;
          crumbs.position.copy(bite.position);
        }
      }
    }
    if (crumble != null) {
      const u = clamp((time - crumble) / 0.48, 0, 1);
      crumbs.visible = !reduced && u < 1;
      crumbs.children.forEach((part, i) => {
        part.position.set(
          Math.cos(2.4 * i) * 0.39 * u,
          0.22 * u * Math.sin(i) - 0.49 * u * u,
          0.07 + 0.18 * u
        );
        part.scale.setScalar(0.028 * (1 - u * u));
      });
      if (u === 1) crumble = null;
    }
  };
}

export function teaTable(home, controls) {
  const { table, cups, saucers } = home;
  const { bind, effect, bears, reduced, say } = controls;
  const snackTick = snacks(home, controls);
  bind(table, 'table', '一起喝茶', () => bears.tea());
  const steam = cups.map((cup, i) => {
    const name = i ? '布布' : '一二';
    const curls = group(cup, 0, 0.29, 0);
    curls.visible = false;
    for (const x of [-0.08, 0.04]) {
      const wisp = line(
        curls,
        0xfff8d9,
        [
          [x, 0, 0],
          [x - 0.023, 0.092, 0],
          [x + 0.02, 0.18, 0],
          [x, 0.26, 0],
        ],
        0.012
      );
      wisp.castShadow = false;
      wisp.material = wisp.material.clone();
      wisp.material.transparent = true;
      wisp.material.depthWrite = false;
    }
    const state = { curls, start: -5 };
    bind(cup, i ? 'red-cup' : 'white-cup', '请' + name + '喝茶', () => bears.tea(i));
    bind(saucers[i], i ? 'red-saucer' : 'white-saucer', '温热' + name + '的茶', (time) => {
      state.start = time;
      effect('clink');
      bears.react('happy', [i]);
      say(name + '的茶又热乎了！');
    });
    return state;
  });
  return (time) => {
    snackTick(time);
    for (const { curls, start } of steam) {
      const age = time - start;
      curls.visible = age >= 0 && age < 1.9;
      if (!curls.visible) continue;
      curls.position.y = 0.29 + (reduced ? 0 : 0.073 * age);
      curls.rotation.z = reduced ? 0 : 0.14 * Math.sin(7 * age);
      for (const wisp of curls.children)
        wisp.material.opacity = 0.89 * (1 - smoothstep(age, 0.6, 1.9));
    }
  };
}
