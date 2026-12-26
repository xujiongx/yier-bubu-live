import * as T from 'three';
import {
  group as g,
  pi,
  box,
  ball,
  cyl,
  ring,
  line,
  flower,
  pot,
  cream,
  oak,
  wood,
  leaf,
  dark,
  honey,
  coral,
} from './shapes.js';
import { fruitPrint } from './fruit-decor.js';

export function buildWindow(room) {
  const win = g(room, -3.934, 2.52, -0.24);
  win.rotation.y = pi / 2;
  const sky = new T.MeshBasicMaterial({ color: 0x9cdfef });
  box(win, sky, 0, 0, 0, 3.04, 2.04, 0.05);
  const day = g(win),
    nightSky = g(win);
  ball(day, new T.MeshBasicMaterial({ color: 0xffda64 }), 0.71, 0.56, 0.042, 0.26, 0.26, 0.039);
  for (let [x, y] of [
    [-0.73, 0.49],
    [0.28, 0.18],
    [0.9, -0.32],
  ])
    for (let k = -1; k <= 1; k++)
      ball(
        day,
        0xfffdf3,
        x + k * 0.16,
        y,
        0.056,
        0.176,
        k ? 0.095 : 0.167,
        0.04
      ).castShadow = false;
  const glint = new T.MeshBasicMaterial({ color: 0xfff5b4 });
  ball(nightSky, glint, 0.7, 0.55, 0.049, 0.26, 0.26, 0.04);
  ball(nightSky, sky, 0.586, 0.623, 0.083, 0.216, 0.216, 0.036);
  for (let k = 1; k < 27; k++)
    ball(
      nightSky,
      glint,
      Math.sin(k * 9.45 + k * 0.48) * 1.16,
      Math.cos(k * 6.96) * 0.67 + 0.16,
      0.09,
      k % 3 ? 0.017 : 0.026
    ).castShadow = false;
  for (let j = -1; j <= 1; j++)
    ball(
      win,
      [0x91c186, 0xb3db87, 0x61adaa][1 + j],
      j * 0.73,
      -0.903,
      0.067,
      0.81,
      0.424 + 0.074 * j,
      0.05
    ).castShadow = false;
  for (let x of [-1.57, 0, 1.57]) box(win, cream, x, 0, 0.13, 0.13, 2.22, 0.164);
  for (let y of [-1.05, 0, 1.05]) box(win, cream, 0, y, 0.14, 3.24, 0.115, 0.16);
  box(win, oak, 0, -1.17, 0.25, 3.65, 0.14, 0.66);

  const curtains = g(win),
    folds = [],
    ties = [];
  box(curtains, wood, 0, 1.21, 0.24, 3.97, 0.082, 0.082);
  for (const s of [-1, 1]) {
    ball(curtains, honey, s * 2, 1.21, 0.24, 0.105);
    for (let i = 0; i < 5; i++) {
      const x = s * (1.11 + i * 0.14),
        z = 0.3 + 0.06 * (i % 2),
        c = i % 2 ? 0xffb996 : 0xff9072;
      const top = box(curtains, c, x, 0.38, z, 0.22, 1.61, 0.2, 0.097);
      const hem = box(curtains, c, x + 0.1 * s, -0.768, z, 0.209, 0.77, 0.2, 0.091);
      const hook = ring(curtains, oak, x - s * 0.148, 1.17, 0.24, 0.069, 0.019);
      top.rotation.z = s * 0.19;
      hem.rotation.z = -s * 0.17;
      hook.rotation.y = pi / 2;
      folds.push({ top, hem, hook, x, z, s, i });
    }
    const clip = g(curtains, s * 1.55, -0.41, 0.34);
    const band = box(clip, cream, 0, 0, 0, 0.83, 0.15, 0.28, 0.071);
    flower(clip, 0, 0.004, 0.148, 0.139, honey);
    ties.push({ clip, band, s });
  }
  // Leave room for the closed curtain between the glass and the flowerpot.
  const seed = pot(win, -0.54, -1.104, 0.455, 0.49, 0xffaa43);
  for (const s of [-1, 0, 1])
    ball(seed, leaf, 0.142 * s, 0.59 + (s ? 0 : 0.09), 0, 0.094, 0.23, 0.097).rotation.z =
      -s * 0.85;
  const sprout = g(seed, 0, 0.43, 0);
  sprout.rotation.y = -0.86;
  cyl(sprout, leaf, 0, 0.485, 0, 0.032, 0.032, 0.97);
  flower(sprout, 0, 0.96, 0.025, 0.34, 0xff8296);
  sprout.visible = false;
  const rain = Array.from({ length: 7 }, (_, i) => {
    const drop = ball(seed, 0x57cffe, 0.16 * Math.cos(4 * i), 0, 0.14, 0.066, 0.11, 0.066);
    drop.visible = false;
    return drop;
  });

  // Gallery and live clock.
  function picture(x, y, w, h, c) {
    const a = g(room, x, y, -2.908);
    box(a, wood, 0, 0, 0, w, h, 0.142, 0.05);
    box(a, cream, 0, 0, 0.073, w - 0.105, h - 0.105, 0.03);
    box(a, c, 0, 0, 0.09, w - 0.22, h - 0.22, 0.03);
    return a;
  }
  const frame = picture(-1.744, 2.823, 1.57, 1.55, 0x357b73);
  const print = fruitPrint(frame);
  const clock = g(room, -0.247, 3.024, -2.868);
  ring(clock, wood, 0, 0, 0, 0.46, 0.068);
  cyl(clock, cream, 0, 0, 0, 0.46, 0.46, 0.092).rotation.x = pi / 2;
  for (let k = 0; k < 12; k++)
    ball(
      clock,
      oak,
      0.358 * Math.sin((k * pi) / 6),
      0.358 * Math.cos((k * pi) / 6),
      0.05,
      k % 3 ? 0.022 : 0.032
    );
  const hour = g(clock),
    minute = g(clock);
  box(hour, dark, 0, 0.096, 0.069, 0.048, 0.214, 0.036);
  box(minute, dark, 0, 0.143, 0.079, 0.03, 0.3, 0.03);
  ball(clock, coral, 0, 0, 0.094, 0.048);
  const clockChimes = g(clock);
  clockChimes.visible = false;
  const brass = new T.MeshBasicMaterial({ color: 0xffb12d });
  for (const s of [-1, 1]) {
    for (const r of [0.575, 0.65]) {
      const arc = [
        [s * (r - 0.03), -0.14, 0],
        [s * r, 0, 0],
        [s * (r - 0.03), 0.14, 0],
      ];
      line(clockChimes, brass, arc, 0.017).castShadow = false;
    }
  }

  const cord = g(room, 0, 0, -2.8),
    bulbs = new T.MeshStandardMaterial({
      color: 0xffe497,
      emissive: 0xffb640,
      emissiveIntensity: 0.3,
    });
  const wire = [];
  for (let i = 0; i <= 32; i++)
    wire.push([-3.96 + i * 0.245, 4.128 - 0.291 * Math.abs(Math.sin((i * pi) / 16)), 0]);
  line(cord, 0x9e6444, wire, 0.012);
  const lamps = [];
  for (let i = 1; i < 32; i += 2) {
    const [x, y] = wire[i];
    const socket = g(cord, x, y, 0);
    cyl(socket, wood, 0, -0.033, 0, 0.026, 0.036, 0.064);
    const bulb = ball(socket, bulbs, 0, -0.107, 0, 0.066, 0.079, 0.068);
    bulb.castShadow = false;
    lamps.push({ socket, bulb });
  }
  return {
    win,
    sky,
    day,
    nightSky,
    curtains,
    folds,
    ties,
    seed,
    sprout,
    rain,
    frame,
    print,
    clock,
    hour,
    minute,
    clockChimes,
    cord,
    bulbs,
    lamps,
  };
}
