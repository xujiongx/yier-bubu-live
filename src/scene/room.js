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
  shadow,
  cup,
  pot,
  cream,
  oak,
  wood,
  pale,
  leaf,
  dark,
  honey,
  coral,
} from './shapes.js';
import { decorate } from './decor.js';
import { cushions, fruitPrint } from './fruit-decor.js';
export function buildRoom(scene) {
  const room = g(scene);
  // Floating plinth, planks and tongue-and-groove wainscoting.
  shadow(room, 0, -0.62, 0.16, 12.4, 9.4, 0.4);
  box(room, wood, -0.1, -0.33, -0.1, 8.46, 0.48, 6.46, 0.18);
  box(room, oak, -0.1, -0.19, -0.1, 8.49, 0.26, 6.49, 0.098);
  box(room, pale, -0.06, -0.095, -0.05, 8.24, 0.13, 6.21, 0.05);
  const colors = [0xf2bf86, 0xf4c791, 0xefb980, 0xf9cd96, 0xf4c086];
  for (let i = 0; i < 12; i++) {
    let x = -4,
      k = i,
      z = -2.75 + i * 0.5;
    for (let end of [-2.96 + (i % 3) * 1.08, 0.44 + (i % 3) * 1.07, 4]) {
      box(
        room,
        colors[(k++ * 7 + i) % 5],
        (x + end) / 2,
        -0.061,
        z,
        end - x - 0.007,
        0.12,
        0.493,
        0.014,
      );
      x = end;
    }
  }
  box(room, 0xffebcc, 0, 2.09, -3.14, 8.12, 4.21, 0.28, 0.065);
  box(room, 0x9ccebb, -4.14, 2.09, -0.13, 0.28, 4.21, 6.28, 0.065);
  for (let i = 0; i < 38; i++)
    box(room, 0xffddbe, -3.91 + i * 0.211, 2.51, -2.999, 0.034, 3.12, 0.004, 0).castShadow = false;
  for (let i = 0; i < 16; i++)
    box(room, 0xeca972, -3.75 + 0.5 * i, 0.47, -2.965, 0.491, 0.97, 0.08, 0.015);
  for (let i = 0; i < 12; i++)
    box(room, 0xeca972, -3.96, 0.47, -2.75 + 0.5 * i, 0.08, 0.97, 0.491, 0.015);
  for (let [y, c, h] of [
    [0.092, oak, 0.19],
    [0.978, oak, 0.126],
    [4.2, oak, 0.159],
  ]) {
    box(room, c, -0.11, y, -3.08, 8.51, h, 0.38, 0.046);
    box(room, c, -4.09, y, -0.08, 0.38, h, 6.4, 0.046);
  }
  box(room, oak, 4, 2.08, -3.11, 0.16, 4.24, 0.33, 0.05);
  box(room, oak, -4.1, 2.08, 2.98, 0.34, 4.24, 0.16, 0.05);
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
      ball(day, 0xfffdf3, x + k * 0.16, y, 0.056, 0.176, k ? 0.095 : 0.167, 0.04).castShadow =
        false;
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
      k % 3 ? 0.017 : 0.026,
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
      0.05,
    ).castShadow = false;
  for (let x of [-1.57, 0, 1.57]) box(win, cream, x, 0, 0.13, 0.13, 2.22, 0.164);
  for (let y of [-1.05, 0, 1.05]) box(win, cream, 0, y, 0.14, 3.24, 0.115, 0.16);
  box(win, oak, 0, -1.17, 0.2, 3.65, 0.14, 0.56);
  box(win, wood, 0, 1.21, 0.24, 3.97, 0.082, 0.082);
  for (let s of [-1, 1]) {
    ball(win, honey, s * 2, 1.21, 0.24, 0.105);
    for (let i = 0; i < 5; i++) {
      let x = s * (1.11 + i * 0.14),
        c = i % 2 ? 0xffb996 : 0xff9072;
      box(win, c, x, 0.38, 0.3 + 0.06 * (i % 2), 0.22, 1.61, 0.2, 0.097).rotation.z = s * 0.19;
      box(win, c, x + 0.1 * s, -0.768, 0.3 + 0.06 * (i % 2), 0.209, 0.77, 0.2, 0.091).rotation.z =
        -s * 0.17;
      ring(win, oak, x - s * 0.148, 1.17, 0.24, 0.069, 0.019).rotation.y = pi / 2;
    }
    box(win, cream, s * 1.55, -0.41, 0.34, 0.83, 0.15, 0.28, 0.071);
    flower(win, s * 1.55, -0.406, 0.488, 0.139, honey);
  }
  const seed = pot(win, -0.54, -1.104, 0.28, 0.49, 0xffaa43);
  for (let s of [-1, 0, 1])
    ball(seed, leaf, 0.142 * s, 0.59 + (s ? 0 : 0.09), 0, 0.094, 0.23, 0.097).rotation.z =
      -s * 0.85;
  // Soft sofa and pillows.
  const sofa = g(room, -1.56, 0, -1.941);
  shadow(sofa, 0, 0.002, 0, 4.96, 2.59, 0.49);
  for (let x of [-1.55, 1.55])
    for (let z of [-0.55, 0.55]) cyl(sofa, wood, x, 0.155, z, 0.117, 0.09, 0.31);
  box(sofa, 0x388675, 0, 0.44, 0, 3.86, 0.46, 1.65, 0.19);
  box(sofa, 0x54ae9c, 0, 1.02, -0.59, 3.83, 1.36, 0.52, 0.26);
  for (let s of [-1, 1]) {
    box(sofa, 0x8ad1bc, s * 0.79, 1.25, -0.38, 1.57, 1.02, 0.45, 0.211).rotation.x = -0.15;
    box(sofa, 0xa6ddc8, s * 0.785, 0.74, 0.15, 1.56, 0.34, 1.22, 0.16);
    box(sofa, 0x67bfad, s * 1.74, 0.82, 0, 0.45, 0.86, 1.69, 0.214);
  }
  cushions(sofa);
  // Gallery and live clock.
  function picture(x, y, w, h, c) {
    const a = g(room, x, y, -2.908);
    box(a, wood, 0, 0, 0, w, h, 0.142, 0.05);
    box(a, cream, 0, 0, 0.073, w - 0.105, h - 0.105, 0.03);
    box(a, c, 0, 0, 0.09, w - 0.22, h - 0.22, 0.03);
    return a;
  }
  const frame = picture(-1.744, 2.823, 1.57, 1.55, 0x357b73);
  fruitPrint(frame);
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
      k % 3 ? 0.022 : 0.032,
    );
  const hour = g(clock),
    minute = g(clock);
  box(hour, dark, 0, 0.096, 0.069, 0.048, 0.214, 0.036);
  box(minute, dark, 0, 0.143, 0.079, 0.03, 0.3, 0.03);
  ball(clock, coral, 0, 0, 0.094, 0.048);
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
  for (let i = 1; i < 32; i += 2) {
    let [x, y] = wire[i];
    cyl(cord, wood, x, y - 0.033, 0, 0.026, 0.036, 0.064);
    ball(cord, bulbs, x, y - 0.107, 0, 0.066, 0.079, 0.068).castShadow = false;
  }

  const deco = decorate(room);
  const rug = g(room, -0.383, 0.028, 0.73);
  rug.scale.z = 0.726;
  for (let i = 0; i < 26; i++)
    ball(
      rug,
      cream,
      2.246 * Math.cos((i * pi) / 13),
      0,
      2.246 * Math.sin((i * pi) / 13),
      0.324,
      0.047,
      0.324,
    );
  cyl(rug, cream, 0, 0.012, 0, 2.292, 2.292, 0.049);
  cyl(rug, 0xffac91, 0, 0.044, 0, 2.17, 2.17, 0.044);
  ring(rug, 0xffd7b6, 0, 0.069, 0, 1.963, 0.021).rotation.x = pi / 2;
  for (let i = 0; i < 46; i++)
    ball(
      rug,
      cream,
      2.079 * Math.cos((i * pi) / 23),
      0.071,
      2.079 * Math.sin((i * pi) / 23),
      0.042,
      0.011,
      0.042,
    );
  const table = g(room, 2.446, 0.003, 1.544);
  const legs = g(table);
  shadow(legs, 0, 0, 0, 2.37, 1.89);
  const supports = Array.from({ length: 3 }, (_, i) =>
    cyl(
      legs,
      wood,
      0.51 * Math.cos((2 * pi * i) / 3),
      0.345,
      0.51 * Math.sin((2 * pi * i) / 3),
      0.073,
      0.105,
      0.69,
    ),
  );
  // Each foot follows the rug edge independently while the top stays level.
  function fitLegs(lower) {
    legs.position.y = lower;
    legs.scale.y = 1 - lower / 0.69;
    const angle = table.rotation.y;
    for (const leg of supports) {
      const { x, z } = leg.position;
      const dx = table.position.x + x * Math.cos(angle) + z * Math.sin(angle) - rug.position.x;
      const dz = table.position.z + z * Math.cos(angle) - x * Math.sin(angle) - rug.position.z;
      const radius = Math.hypot(dx, dz / rug.scale.z);
      const ground = 0.003 + 0.091 * (1 - T.MathUtils.smoothstep(radius, 2.14, 2.55));
      const length = (table.position.y + 0.69 - ground) / legs.scale.y;
      leg.scale.y = length / 0.69;
      leg.position.y = 0.69 - length / 2;
    }
  }
  cyl(table, oak, 0, 0.672, 0, 0.82, 0.78, 0.16);
  ball(table, 0xffcf8a, 0, 0.751, 0, 0.825, 0.067, 0.825);
  const cups = [cup(room, cream), cup(room, coral)];
  const saucers = cups.map(() => {
    const saucer = g(table);
    cyl(saucer, cream, 0, -0.015, 0, 0.23, 0.19, 0.03);
    ring(saucer, 0xf0bc7c, 0, 0.001, 0, 0.217, 0.009).rotation.x = pi / 2;
    return saucer;
  });
  const cookie = g(table, 0, 0.814, 0.308);
  cyl(cookie, cream, 0, 0.023, 0, 0.23, 0.197, 0.045);
  for (let i = 0; i < 3; i++) {
    cyl(cookie, 0xcf8041, 0.01 * Math.cos(i), 0.077 + i * 0.068, 0, 0.156, 0.16, 0.063);
    for (let j = 0; j < 5; j++)
      ball(
        cookie,
        wood,
        0.093 * Math.cos(j * 1.24),
        0.108 + i * 0.068,
        0.093 * Math.sin(j * 1.24),
        0.02,
        0.013,
        0.02,
      );
  }
  const hemi = new T.HemisphereLight(0xfff7ee, 0xffd5c8, 1.73),
    sun = new T.DirectionalLight(0xfff1d8, 1.97),
    fill = new T.DirectionalLight(0xfff5f1, 0.52);
  sun.position.set(1.8, 8, 5);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, bottom: -6, top: 6, near: 0.1, far: 22 });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.018;
  fill.position.set(5, 3, -4);
  scene.add(hemi, sun, fill);
  const lampLight = new T.PointLight(0xffa451, 2.5, 6.7, 1.45);
  lampLight.position.set(3.1, 1.974, -2.06);
  room.add(lampLight);
  const rim = new T.PointLight(0xffce81, 0, 5.1, 1.55);
  rim.position.set(-0.75, 2.75, 2.18);
  room.add(rim);
  const glow = new T.PointLight(0xffc574, 0, 6.9, 1.7);
  glow.position.set(-1.63, 3.18, -1.13);
  room.add(glow);
  function lighting(night, lit) {
    hemi.color.set(night ? 0xa3b1ff : 0xfff7ee);
    hemi.groundColor.set(night ? 0xc090dc : 0xffd5c8);
    hemi.intensity = night ? 0.96 : 1.73;
    sun.color.set(night ? 0x96aaff : 0xfff1d8);
    sun.intensity = night ? 0.85 : 1.97;
    fill.intensity = night ? 0.19 : 0.52;
    sky.color.set(night ? 0x373d81 : 0x9cdfef);
    day.visible = !night;
    nightSky.visible = night;
    lampLight.intensity = lit ? (night ? 9 : 2.5) : 0;
    glow.intensity = night ? 3.4 : 0;
    rim.intensity = night ? 1.53 : 0;
    deco.lampShade.emissiveIntensity = lit ? (night ? 1.4 : 0.24) : 0;
    bulbs.emissiveIntensity = night ? 2.85 : 0.25;
  }
  function clockTick() {
    const d = new Date();
    minute.rotation.z = (-d.getMinutes() * pi) / 30;
    hour.rotation.z = (-(d.getHours() + d.getMinutes() / 60) * pi) / 6;
  }
  return {
    room,
    win,
    sofa,
    clock,
    frame,
    table,
    legs,
    fitLegs,
    saucers,
    cups,
    lighting,
    clockTick,
    ...deco,
  };
}
