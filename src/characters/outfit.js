import {
  ball,
  contour,
  felt,
  forward,
  group,
  heart,
  loft,
  star,
  surface,
  tube,
} from './pure-geometry.js';

const ivory = '#fff5de';
const gold = '#ffca45';
const roundness = 2.15;

// The shirt and lower garment share a seam and replace the covered torso.
// There is no second skin underneath to poke through during a seated pose.
export function dress(body, skirt) {
  const fabric = felt(skirt ? '#f37f96' : '#76afe5');
  const trim = felt(skirt ? '#cf526d' : '#467fc1');
  const shirt = felt(skirt ? '#fff1d9' : '#ffe4a6');
  const profile = [
    [0.19, 0, 0],
    [0.213, 0.374, 0.338],
    skirt ? [0.261, 0.69, 0.593] : [0.258, 0.528, 0.455],
    skirt ? [0.305, 0.741, 0.639] : [0.375, 0.638, 0.529],
    skirt ? [0.368, 0.737, 0.632] : [0.465, 0.659, 0.559],
    skirt ? [0.555, 0.694, 0.603] : [0.58, 0.667, 0.578],
    [0.72, 0.66, 0.574],
    [0.795, 0.649, 0.566],
    [0.99, 0.587, 0.515],
    [1.17, 0.506, 0.451],
    [1.31, 0.381, 0.326],
    [1.43, 0, 0],
  ];
  const front = forward(profile, roundness);
  const pleat = ([x, y, z], a) => {
    const fold = 0.016 * Math.cos(14 * a) * Math.max(0, (0.57 - y) / 0.3);
    return [x * (1 + fold), y - fold * 0.62, z * (1 + fold)];
  };
  const sides = 84,
    steps = 5;
  const coat = contour(
    loft(
      body,
      fabric,
      profile,
      roundness,
      sides,
      steps * (profile.length - 1),
      skirt ? pleat : null,
    ),
    0.014,
  );
  coat.name = skirt ? '草莓背带裙' : '星星背带裤';
  const row = sides * 6;
  const waist = 6 * steps;
  coat.material = [fabric, shirt, trim, felt(ivory)];
  const edge = 3 * steps;
  if (skirt) {
    coat.geometry.addGroup(0, edge * row, 0);
    coat.geometry.addGroup(edge * row, 2 * row, 3);
  }
  const start = skirt ? edge + 2 : 0;
  coat.geometry.addGroup(start * row, (waist - start) * row, 0);
  coat.geometry.addGroup(waist * row, 2 * row, 2);
  coat.geometry.addGroup((waist + 2) * row, coat.geometry.index.count - (waist + 2) * row, 1);

  // Fit the straps, bib and seams to the fabric on both sides of the body.
  const detail = group(body, 0, 0, 0, '背带与刺绣');
  function panel(parent, material, bottom, top, width, offset, lift) {
    const shape = surface(parent, material, 24, 10, (u, t) => {
      const x = offset(t) + (u - 0.5) * width;
      const y = bottom + t * (top - bottom);
      return [x, y, front(x, y) + lift];
    });
    shape.castShadow = false;
  }
  function seam(parent, material, width, y, lift) {
    const path = Array.from({ length: 17 }, (_, i) => {
      const x = ((i - 8) * width) / 16;
      return [x, y, front(x, y) + lift];
    });
    tube(parent, material, path, 0.011).castShadow = false;
  }
  for (const sign of [1, -1]) {
    const side = group(detail);
    if (sign < 0) side.rotation.y = Math.PI;
    panel(side, fabric, 0.689, 0.952, 0.786, () => 0, 0.009);
    seam(side, trim, 0.785, 0.948, 0.011);
    for (const s of [-1, 1]) {
      panel(side, fabric, 0.897, 1.235, 0.118, (t) => s * (0.288 + 0.078 * t), 0.017);
      const x = s * 0.29;
      const stud = group(side, x, 0.902, front(x, 0.902) + 0.026);
      stud.rotation.y = s * 0.42;
      ball(stud, trim, 0, 0, 0, 0.061, 0.061, 0.017, 16);
      ball(stud, gold, 0, 0, 0.01, 0.049, 0.049, 0.019, 16);
    }
  }
  if (skirt) {
    const berry = group(detail, 0, 0.786, front(0, 0.786) + 0.025, '小草莓');
    heart(berry, '#e53348', 0, 0, 0, 0.132);
    for (const s of [-1, 1]) {
      ball(berry, '#68a54e', s * 0.046, 0.089, 0.041, 0.072, 0.027, 0.017, 16).rotation.z =
        -s * 0.36;
      ball(berry, ivory, s * 0.04, 0.011, 0.047, 0.009, 0.015, 0.006, 10);
    }
    ball(berry, ivory, 0, -0.043, 0.047, 0.009, 0.015, 0.006, 10);
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.218,
        y = 0.489 + (i % 2 === 0 ? 0 : 0.05);
      const flower = group(detail, x, y, front(x, y) + 0.013);
      flower.rotation.set(-0.19, x * 1.32, i * 0.41, 'YXZ');
      for (let j = 0; j < 5; j++) {
        const a = (j * 2 * Math.PI) / 5;
        ball(flower, ivory, 0.035 * Math.sin(a), 0.035 * Math.cos(a), 0, 0.025, 0.026, 0.012, 10);
      }
      ball(flower, gold, 0, 0, 0.011, 0.022, 0.022, 0.013, 10);
    }
  } else {
    panel(detail, trim, 0.468, 0.763, 0.43, () => 0, 0.024);
    panel(detail, fabric, 0.487, 0.751, 0.398, () => 0, 0.03);
    seam(detail, ivory, 0.393, 0.743, 0.037);
    star(detail, gold, 0, 0.608, front(0, 0.608) + 0.035, 0.112).rotation.z = -0.12;
  }
  return { shirt, fabric };
}
