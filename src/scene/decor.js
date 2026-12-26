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
  heart,
  shadow,
  pot,
  cream,
  oak,
  wood,
  pale,
  leaf,
  dark,
  honey,
  coral,
  mint,
} from './shapes.js';

// The trays slide beyond the cabinet top before the spring toys pop up.
function surprise(cabinet, side) {
  const tray = g(cabinet, side, 0.28, 0.036);
  box(tray, pale, 0, 0, 0, 0.72, 0.046, 0.732, 0.02);
  const stand = g(tray, 0, 0.023, 0.05);
  const toy = g(stand);
  if (side < 0) {
    cyl(stand, mint, 0, 0.045, 0, 0.192, 0.209, 0.09);
    ball(toy, honey, 0, 0.166, 0, 0.206, 0.187, 0.187);
    ball(toy, cream, 0, 0.092, 0.119, 0.134, 0.093, 0.055);
    for (const s of [-1, 1]) {
      ball(toy, dark, s * 0.077, 0.212, 0.17, 0.023);
      ball(toy, 0xffd86c, s * 0.197, 0.143, 0, 0.056, 0.099, 0.099).rotation.z = s * 0.4;
    }
    ball(toy, coral, 0, 0.159, 0.198, 0.058, 0.03, 0.045);
  } else {
    box(stand, coral, 0, 0.116, 0, 0.454, 0.232, 0.351, 0.03);
    box(stand, cream, 0, 0.117, 0, 0.082, 0.237, 0.36, 0.009);
    box(stand, honey, 0, 0.25, 0, 0.5, 0.066, 0.39, 0.02);
    heart(toy, 0, 0.137, 0, 0.181);
    for (const s of [-1, 1]) ring(stand, cream, s * 0.074, 0.326, 0.082, 0.062, 0.018);
  }
  const base = side < 0 ? 0.09 : 0.283;
  const spring = g(stand, 0, base, 0);
  spring.visible = false;
  toy.position.y = side < 0 ? base : 0.143;
  line(
    spring,
    oak,
    Array.from({ length: 49 }, (_, i) => [
      0.061 * Math.sin((i * pi) / 4),
      i / 48,
      (i === 48 ? 0 : 0.061) * Math.cos((i * pi) / 4),
    ]),
    0.015
  );
  return { tray, toy, base, spring };
}

export function decorate(room) {
  const cabinet = g(room, 2.05, 0, -2.398),
    deep = 0x2e7667;
  const disk = (p, c, x, y, z, r, d) => {
    let a = cyl(p, c, x, y, z, r, r, d);
    a.rotation.x = pi / 2;
    return a;
  };
  const books = [],
    doors = [];
  function book(p, c, x, y, z, w, h, d) {
    const a = g(p, x, y, z);
    const spine = g(a, 0, 0, d / 2);
    box(spine, c, 0, h / 2, 0, w, h, 0.034, 0.012);
    const halves = [-1, 1].map((s) => {
      const half = g(a, 0, 0, d / 2);
      box(half, cream, (s * w) / 4, h / 2, -d / 2, w / 2 - 0.012, h - 0.026, d - 0.021, 0.006);
      box(half, c, (s * (w - 0.016)) / 2, h / 2, -d / 2, 0.016, h, d, 0.008);
      return half;
    });
    for (let v of [0.18, 0.77]) box(spine, cream, 0, v * h, 0.019, w * 0.78, 0.018, 0.008);
    books.push({ root: a, halves, spine, w, h, d });
    return a;
  }
  shadow(cabinet, 0, 0.003, 0, 4.15, 1.83, 0.51);
  for (let x of [-1.28, 1.28])
    for (let z of [-0.321, 0.321]) cyl(cabinet, wood, x, 0.124, z, 0.087, 0.063, 0.248);
  box(cabinet, oak, 0, 0.219, 0, 3.012, 0.074, 0.865, 0.032);
  box(cabinet, wood, 0, 0.54, -0.409, 2.96, 0.61, 0.047, 0.01);
  box(cabinet, pale, 0, 0.886, 0, 3.13, 0.137, 0.965, 0.062);
  const bookStand = g(cabinet, 0, 0.802, 0.02);
  box(bookStand, oak, 0, 0, 0, 0.986, 0.034, 0.8, 0.016);
  box(bookStand, honey, 0, 0, 0.413, 0.254, 0.05, 0.032, 0.014);
  for (let s of [-1, 1]) {
    box(cabinet, oak, s * 1.473, 0.542, 0, 0.066, 0.58, 0.865, 0.022);
    box(cabinet, oak, s * 0.558, 0.542, 0, 0.034, 0.58, 0.865, 0.012);
    const hinge = g(cabinet, s * 1.455, 0.542, 0.46);
    box(hinge, 0xe89951, -s * 0.442, 0, 0, 0.881, 0.578, 0.068);
    for (let j = 0; j < 9; j++)
      box(hinge, 0xf4b567, s * (-0.709 + j * 0.082), 0, 0.036, 0.049, 0.522, 0.041, 0.018);
    ball(hinge, wood, -s * 0.784, -0.009, 0.051, 0.069, 0.069, 0.049);
    ball(hinge, honey, -s * 0.784, -0.003, 0.085, 0.056);
    doors.push({ hinge, side: s, ...surprise(cabinet, s) });
  }
  for (let j = 0; j < 6; j++)
    book(
      cabinet,
      [deep, mint, honey, coral, cream, 0x5189a4][j],
      -0.464 + j * 0.138,
      0.256,
      0.32,
      0.131,
      [0.453, 0.424, 0.478, 0.375, 0.453, 0.443][j],
      0.329
    );
  book(cabinet, 0xd66a48, 0.468, 0.27, 0.318, 0.14, 0.483, 0.339).rotation.z = 0.21;
  const radio = g(room, 1.228, 0.957, -2.349);
  radio.rotation.y = 0.1;
  for (let s of [-1, 1]) {
    cyl(radio, wood, s * 0.394, 0.048, 0, 0.074, 0.066, 0.096);
    box(radio, wood, s * 0.33, 0.724, 0, 0.05, 0.26, 0.055);
  }
  box(radio, wood, 0, 0.835, 0, 0.706, 0.064, 0.062);
  box(radio, mint, 0, 0.385, 0, 1.103, 0.629, 0.431, 0.107);
  disk(radio, cream, -0.243, 0.383, 0.219, 0.247, 0.025);
  disk(radio, deep, -0.243, 0.383, 0.238, 0.222, 0.026);
  for (let j = -5; j <= 5; j++)
    box(
      radio,
      0x8ad6be,
      -0.243,
      0.383 + j * 0.036,
      0.255,
      2 * Math.sqrt(0.207 ** 2 - (j * 0.036) ** 2),
      0.013,
      0.014,
      0.006
    );
  box(radio, cream, 0.247, 0.477, 0.22, 0.477, 0.162, 0.032);
  box(radio, wood, 0.247, 0.477, 0.245, 0.431, 0.118, 0.032);
  for (let j = 0; j < 13; j++)
    box(radio, cream, 0.066 + j * 0.03, 0.49, 0.265, 0.008, j % 3 ? 0.031 : 0.061, 0.008);
  const needle = box(radio, coral, 0.24, 0.474, 0.272, 0.018, 0.1, 0.022);
  const knobs = [0.121, 0.369].map((x) => {
    const knob = g(radio, x, 0.25, 0.269);
    disk(radio, wood, x, 0.25, 0.227, 0.088, 0.04);
    disk(knob, honey, 0, 0, 0, 0.069, 0.05);
    box(knob, cream, 0, 0.034, 0.029, 0.016, 0.055, 0.013);
    return knob;
  });
  for (let j = 0; j < 2; j++) {
    const b = book(
      cabinet,
      [coral, honey][j],
      0.215 + j * 0.02,
      0.957 + j * 0.128,
      0.122,
      0.125,
      0.664,
      0.418
    );
    b.rotation.z = pi / 2;
    b.position.x += 0.314;
    b.position.y += 0.062;
  }
  const lamp = g(room, 3.093, 0.957, -2.39);
  const lampShade = new T.MeshStandardMaterial({
    color: 0xff722e,
    emissive: 0xff882e,
    roughness: 0.48,
  });
  cyl(lamp, wood, 0, 0.042, 0, 0.231, 0.225, 0.083);
  ball(lamp, cream, 0, 0.086, 0, 0.231, 0.08, 0.231);
  cyl(lamp, cream, 0, 0.27, 0, 0.097, 0.179, 0.369);
  ball(lamp, 0xffd26b, 0, 0.443, 0, 0.36, 0.081, 0.36);
  const dome = ball(lamp, lampShade, 0, 0.493, 0, 0.437, 0.348, 0.437);
  dome.geometry = dome.geometry.clone();
  const pos = dome.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0) pos.setY(i, pos.getY(i) * 0.2);
  dome.geometry.computeVertexNormals();
  ball(lamp, honey, 0, 0.831, 0, 0.051, 0.035, 0.051);
  const pull = g(lamp, 0.296, 0.43, 0.067);
  const string = cyl(pull, wood, 0, -0.136, 0, 0.011, 0.011, 0.272);
  const tassel = ball(pull, honey, 0, -0.272, 0, 0.045);
  const shelf = g(room, 1.963, 2.378, -2.74);
  box(shelf, pale, 0, 0, 0, 2.914, 0.109, 0.531, 0.04);
  for (let x of [-1.131, 1.131])
    box(shelf, oak, x, -0.138, -0.14, 0.109, 0.295, 0.188).rotation.x = 0.352;
  const windChimes = g(shelf, 0.274, -0.05, 0.082);
  const bells = [-1, 0, 1].map((s) => {
    const a = g(windChimes, s * 0.172);
    const drop = s ? 0.137 : 0.23;
    cyl(a, oak, 0, -drop / 2, 0, 0.008, 0.008, drop);
    cyl(a, honey, 0, -drop - 0.058, 0, 0.035, 0.076, 0.128);
    ball(a, coral, 0, -drop - 0.136, 0, 0.035);
    return a;
  });
  windChimes.visible = false;
  for (let j = 0; j < 3; j++)
    book(
      shelf,
      [0x61baa2, coral, honey][j],
      -0.598,
      0.111 + j * 0.114,
      0.016,
      0.113,
      0.689 - j * 0.062,
      0.37
    ).rotation.z = pi / 2;
  const orange = g(shelf, -0.933, 0.538, 0.021);
  ball(orange, 0xff962a, 0, 0, 0, 0.158, 0.143, 0.151);
  ball(orange, leaf, 0.05, 0.147, -0.009, 0.093, 0.042, 0.051).rotation.z = 0.31;
  const art = g(shelf, 0.043, 0.501, -0.047);
  art.rotation.x = -0.115;
  box(art, wood, 0, 0, 0, 0.998, 0.903, 0.084);
  const skyPrint = new T.MeshStandardMaterial({ color: cream });
  box(art, skyPrint, 0, 0, 0.056, 0.884, 0.791, 0.039);
  const sunset = disk(art, 0xff7c45, 0.141, 0.144, 0.083, 0.167, 0.011);
  const moonrise = g(art, -0.156, 0.144, 0.083);
  disk(moonrise, 0xffefac, 0, 0, 0, 0.146, 0.011);
  disk(moonrise, skyPrint, 0.06, 0.043, 0.01, 0.129, 0.009).castShadow = false;
  const stars = g(art);
  for (let i = 0; i < 6; i++)
    ball(stars, cream, 0.054 + i * 0.063, 0.145 + 0.154 * Math.sin(i * 4), 0.084, 0.018);
  moonrise.visible = stars.visible = false;
  ball(art, mint, 0.097, -0.277, 0.11, 0.29, 0.109, 0.026);
  ball(art, deep, -0.139, -0.255, 0.14, 0.274, 0.138, 0.023);
  const vase = g(shelf, 1.019, 0.055, 0.011);
  const glaze = new T.MeshStandardMaterial({ color: 0x55b6aa, roughness: 0.36 });
  ball(vase, glaze, 0, 0.21, 0, 0.184, 0.229, 0.182);
  cyl(vase, glaze, 0, 0.391, 0, 0.1, 0.084, 0.194);
  const stems = [-1, 0, 1].map((s) => {
    const stem = g(vase, 0, 0.43, 0);
    const height = 0.445 - s * s * 0.136;
    line(
      stem,
      deep,
      [
        [0, 0, 0],
        [s * 0.08, 0.206, 0],
        [s * 0.17, height, 0],
      ],
      0.014
    );
    const bloom = flower(stem, s * 0.17, height, 0.02, 0.123, [honey, cream, coral][s + 1]);
    return { stem, bloom };
  });
  const plant = g(room, 3.352, 0, -0.576);
  shadow(plant, 0, 0.004, 0, 1.45, 1.347, 0.43);
  pot(plant, 0, 0, 0, 1.37, 0xcf643d);
  const leaves = g(plant, 0, 0.566, 0);
  for (let i = 0; i < 12; i++) {
    const a = g(leaves);
    a.rotation.y = 2.4 * i;
    const h = 0.428 + i * 0.068,
      r = i > 9 ? 0.174 : i % 2 ? 0.524 : 0.416;
    line(
      a,
      0x36744d,
      [
        [0, 0, 0],
        [r * 0.21, h * 0.55, 0],
        [r, h, 0],
      ],
      0.021
    );
    const b = g(a, r, h, 0);
    b.rotation.z = -(i > 9 ? 0.32 : i % 3 === 0 ? 1.023 : 0.749);
    ball(b, [0x518e4a, 0x87b84d, 0x3f9168, 0x65a83e][i % 4], 0, 0.087, 0, 0.17, 0.341, 0.08);
    line(
      b,
      0xa6c35b,
      [
        [0, -0.127, 0.061],
        [0, 0.08, 0.081],
        [0, 0.295, 0.063],
      ],
      0.009
    );
  }
  return {
    lamp,
    radio,
    plant,
    leaves,
    needle,
    lampShade,
    cabinet,
    doors,
    books,
    bookStand,
    shelf,
    windChimes,
    bells,
    orange,
    knobs,
    pull,
    string,
    tassel,
    vase,
    glaze,
    stems,
    art,
    skyPrint,
    sunset,
    moonrise,
    stars,
  };
}
