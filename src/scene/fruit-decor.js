import { Color, Float32BufferAttribute, MeshStandardMaterial, SphereGeometry } from 'three';
import { ball, cream, group, heart, line, mesh } from './shapes.js';

// Shared fabric forms, used at full depth for the cushions and shallow relief for the print.
function fabric(berry) {
  const geo = new SphereGeometry(1, 60, 40);
  const p = geo.getAttribute('position');
  const rgb = [],
    top = new Color(berry ? 0xff6675 : 0xffe5a6),
    bottom = new Color(berry ? 0xd82b50 : 0xff737f);
  const tint = new Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    if (berry) {
      const width = 1 + 0.34 * y;
      p.setXYZ(i, x * width, y, z * width);
      tint.copy(bottom).lerp(top, (y + 1) * 0.5);
    } else {
      const cleft = Math.exp(-((x - 0.13 * z * (1 - y)) ** 2) / 0.029);
      const groove = cleft * Math.max(0, y + 0.58);
      p.setXYZ(i, x * (1 + 0.21 * y), y - 0.19 * groove * Math.max(y, 0), z * (1 - groove * 0.16));
      tint
        .copy(bottom)
        .lerp(top, (1 - y) * 0.5)
        .multiplyScalar(1 - 0.18 * groove);
    }
    rgb.push(tint.r, tint.g, tint.b);
  }
  geo.setAttribute('color', new Float32BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  return geo;
}
const forms = [fabric(false), fabric(true)];
const cloth = new MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
const mint = 0x3d9f73,
  sprout = 0x81ba52;

function fruit(parent, berry, x, y, z, width, height, depth) {
  const f = group(parent, x, y, z);
  const shape = group(f);
  shape.scale.set(width, height, depth);
  mesh(shape, forms[Number(berry)], cloth, 0, 0, 0);
  if (berry) {
    // Rows follow the curvature so that the pips stay sewn into the fabric.
    for (const [h, count] of [
      [0.38, 3],
      [0.06, 4],
      [-0.27, 3],
      [-0.56, 2],
    ]) {
      const r = Math.sqrt(1 - h * h) * (1 + 0.34 * h);
      for (let j = 0; j < count; j++) {
        const a = (j - (count - 1) * 0.5) * 0.56;
        const pip = ball(shape, 0xffed9d, r * Math.sin(a), h, r * Math.cos(a), 0.064, 0.095, 0.061);
        pip.rotation.y = a;
      }
    }
    for (const s of [-1, 1]) {
      ball(shape, mint, s * 0.32, 0.873, 0.32, 0.49, 0.182, 0.21).rotation.z = -s * 0.27;
      ball(shape, sprout, s * 0.22, 1.02, -0.14, 0.41, 0.17, 0.19).rotation.z = s * 0.43;
    }
    ball(shape, 0x63b950, 0, 0.84, 0.5, 0.175, 0.33, 0.203).rotation.x = -0.65;
  } else {
    line(
      shape,
      0x854f39,
      [
        [0, 0.65, 0],
        [0.04, 1.01, 0],
        [0.185, 1.23, 0],
      ],
      0.061
    );
    ball(shape, mint, -0.37, 1.0, 0.082, 0.52, 0.21, 0.2).rotation.z = -0.39;
    ball(shape, sprout, 0.38, 1.017, 0.09, 0.39, 0.147, 0.17).rotation.z = 0.35;
    ball(shape, 0xffe0d8, -0.52, 0.38, 0.803, 0.095, 0.213, 0.046).rotation.set(
      -0.37,
      -0.61,
      -0.48
    );
  }
  return f;
}

export function cushions(sofa) {
  const berry = fruit(sofa, true, -1.02, 1.28, 0.19, 0.377, 0.399, 0.237);
  berry.rotation.set(-0.32, 0.27, 0.205);
  const peach = fruit(sofa, false, 0.994, 1.28, 0.2, 0.433, 0.399, 0.247);
  peach.rotation.set(-0.295, -0.13, -0.22);
  return [berry, peach];
}

export function fruitPrint(frame) {
  const artwork = group(frame, 0, 0, 0.112);
  const berry = fruit(artwork, true, -0.276, -0.091, 0.053, 0.248, 0.277, 0.066);
  berry.rotation.z = 0.26;
  const peach = fruit(artwork, false, 0.235, -0.084, 0.062, 0.287, 0.267, 0.069);
  peach.rotation.z = -0.23;
  const love = heart(artwork, 0, 0.345, 0.03, 0.125, 0xffdf7c);
  line(
    artwork,
    cream,
    [
      [-0.5, -0.414, 0.014],
      [-0.2, -0.475, 0.014],
      [0.2, -0.475, 0.014],
      [0.5, -0.414, 0.014],
    ],
    0.022
  );
  return { berry, peach, love };
}
