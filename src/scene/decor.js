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
export function decorate(room) {
  const cabinet = g(room, 2.05, 0, -2.398),
    deep = 0x2e7667;
  const disk = (p, c, x, y, z, r, d) => {
    let a = cyl(p, c, x, y, z, r, r, d);
    a.rotation.x = pi / 2;
    return a;
  };
  function book(p, c, x, y, z, w, h, d) {
    const a = g(p, x, y, z);
    box(a, cream, 0, h / 2, 0, w - 0.026, h - 0.026, d - 0.021, 0.006);
    box(a, c, 0, h / 2, d / 2, w, h, 0.034, 0.012);
    for (let s of [-1, 1]) box(a, c, (s * (w - 0.016)) / 2, h / 2, 0, 0.016, h, d, 0.008);
    for (let v of [0.18, 0.77]) box(a, cream, 0, v * h, d / 2 + 0.019, w * 0.78, 0.018, 0.008);
    return a;
  }
  shadow(cabinet, 0, 0.003, 0, 4.15, 1.83, 0.51);
  for (let x of [-1.28, 1.28])
    for (let z of [-0.321, 0.321]) cyl(cabinet, wood, x, 0.124, z, 0.087, 0.063, 0.248);
  box(cabinet, oak, 0, 0.542, 0, 3.012, 0.72, 0.865, 0.072);
  box(cabinet, pale, 0, 0.886, 0, 3.13, 0.137, 0.965, 0.062);
  box(cabinet, wood, 0, 0.542, 0.434, 2.932, 0.586, 0.022);
  for (let s of [-1, 1]) {
    box(cabinet, 0xe89951, s * 1.013, 0.542, 0.46, 0.881, 0.578, 0.068);
    for (let j = 0; j < 9; j++)
      box(cabinet, 0xf4b567, s * (0.746 + j * 0.082), 0.542, 0.496, 0.049, 0.522, 0.041, 0.018);
    ball(cabinet, wood, s * 0.671, 0.533, 0.511, 0.069, 0.069, 0.049);
    ball(cabinet, honey, s * 0.671, 0.539, 0.545, 0.056);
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
  book(cabinet, 0xd66a48, 0.474, 0.259, 0.318, 0.14, 0.483, 0.339).rotation.z = 0.268;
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
  for (let x of [0.121, 0.369]) {
    disk(radio, wood, x, 0.25, 0.227, 0.088, 0.04);
    disk(radio, honey, x, 0.25, 0.269, 0.069, 0.05);
    box(radio, cream, x, 0.284, 0.298, 0.016, 0.055, 0.013);
  }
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
  cyl(lamp, wood, 0.237, 0.29, 0.067, 0.011, 0.011, 0.273);
  ball(lamp, honey, 0.237, 0.156, 0.067, 0.045);
  const shelf = g(room, 1.963, 2.378, -2.74);
  box(shelf, pale, 0, 0, 0, 2.914, 0.109, 0.531, 0.04);
  for (let x of [-1.131, 1.131])
    box(shelf, oak, x, -0.138, -0.14, 0.109, 0.295, 0.188).rotation.x = 0.352;
  for (let j = 0; j < 3; j++)
    book(
      shelf,
      [0x61baa2, coral, honey][j],
      -0.598,
      0.11 + j * 0.114,
      0.016,
      0.113,
      0.689 - j * 0.062,
      0.37
    ).rotation.z = pi / 2;
  ball(shelf, 0xff962a, -0.933, 0.509, 0.021, 0.158, 0.143, 0.151);
  ball(shelf, leaf, -0.883, 0.656, 0.012, 0.093, 0.042, 0.051).rotation.z = 0.31;
  const art = g(shelf, 0.043, 0.501, -0.047);
  art.rotation.x = -0.115;
  box(art, wood, 0, 0, 0, 0.998, 0.903, 0.084);
  box(art, cream, 0, 0, 0.056, 0.884, 0.791, 0.039);
  disk(art, 0xff7c45, 0.141, 0.144, 0.082, 0.167, 0.017);
  ball(art, mint, 0.097, -0.277, 0.095, 0.29, 0.109, 0.026);
  ball(art, deep, -0.139, -0.255, 0.122, 0.274, 0.138, 0.023);
  const vase = g(shelf, 1.019, 0.055, 0.011);
  ball(vase, 0x55b6aa, 0, 0.21, 0, 0.184, 0.229, 0.182);
  cyl(vase, mint, 0, 0.391, 0, 0.1, 0.084, 0.194);
  for (let s of [-1, 0, 1]) {
    line(
      vase,
      deep,
      [
        [0, 0.43, 0],
        [s * 0.08, 0.636, 0],
        [s * 0.17, 0.875 - s * s * 0.136, 0],
      ],
      0.014
    );
    flower(vase, s * 0.17, 0.875 - s * s * 0.136, 0.02, 0.123, [honey, cream, coral][s + 1]);
  }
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
  return { lamp, radio, plant, leaves, needle, lampShade };
}
