// A unit equals half the width of the head. Local +Y is up, +Z is forward.
import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  CubicBezierCurve3,
} from 'three';
const tau = Math.PI * 2,
  V = (...p) => new Vector3(...p);
export const colors = {
  ivory: 0xfffefd,
  cocoa: 0x48241c,
  toffee: 0xe4ad92,
  rose: 0xffc2bb,
  apricot: 0xfeca8c,
};
// Two single vertices close the ends. All other sections share boundary rings.
export function rings(steps, segments, point) {
  const pos = [],
    faces = [];
  for (let i = 0; i <= steps; i++) {
    const start = pos.length / 3,
      last = i === steps;
    for (let j = 0; j < (last || !i ? 1 : segments); j++) pos.push(...point(i, (j * tau) / segments));
    if (!i) continue;
    for (let j = 0; j < segments; j++) {
      const k = (j + 1) % segments;
      if (i === 1) faces.push(0, start + k, start + j);
      else if (last) faces.push(start - segments + j, start - segments + k, start);
      else {
        let a = start - segments + j,
          b = start - segments + k,
          c = start + j,
          d = start + k;
        faces.push(a, b, c, b, d, c);
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}
// Uniform cubic B-spline. Mirrored end controls create smooth poles.
function smoothProfile(control, n = 4) {
  let count = control.length - 1,
    out = [];
  const near = (i, j) => control[i].map((v, k) => (k === 0 ? 1.5 * v - control[j][k] * 0.5 : v));
  const pts = control.slice();
  pts[0] = near(0, 1);
  pts[count] = near(count, count - 1);
  function get(i) {
    if (i >= 0 && i <= count) return pts[i];
    const b = i < 0 ? 0 : count,
      t = i < 0 ? 1 : count - 1;
    return pts[t].map((v, k) => (k === 0 ? v : 2 * pts[b][k] - v));
  }
  for (let i = 0; i < count; i++) {
    const p = get(i - 1),
      q = get(i),
      r = get(i + 1),
      s = get(i + 2);
    for (let j = 0; j < n; j++) {
      const t = j / n,
        u = 1 - t;
      out.push(
        p.map(
          (v, k) =>
            (v * u ** 3 +
              (4 - 6 * t * t + 3 * t ** 3) * q[k] +
              (4 - 6 * u * u + 3 * u ** 3) * r[k] +
              s[k] * t ** 3) /
            6,
        ),
      );
    }
  }
  out[0] = control[0];
  return [...out, control[count]];
}
// Height, half width, half depth, forward shift and lateral shift.
export function loft(profile, sides = 80, detail = 4) {
  const sections = smoothProfile(
    profile.map(([y, w, d = w, z = 0, x = 0]) => [y, w, d, z, x]),
    detail,
  );
  const geo = rings(sections.length - 1, sides, (i, a) => {
    const [y, w, d, z, x] = sections[i];
    return [x + w * Math.sin(a), y, z + d * Math.cos(a)];
  });
  function front(x, y) {
    let i = 0,
      j = sections.length - 1;
    while (j - i > 1) {
      let k = (i + j) >> 1;
      if (sections[k][0] < y) i = k;
      else j = k;
    }
    const l = sections[i],
      h = sections[j],
      u = (y - l[0]) / (h[0] - l[0]);
    const [, w, d, z, c] = l.map((a, k) => a + (h[k] - a) * u);
    return z + d * Math.sqrt(Math.max(0, 1 - ((x - c) / w) ** 2));
  }
  return { geo, front };
}
export function round(w, h, d, dx = 0, y = 0, z = 0, n = 48) {
  return rings(n / 2, n, (i, a) => {
    let lat = (i / n - 0.25) * tau,
      r = Math.cos(lat);
    return [dx + Math.sin(a) * r * w, y + h * Math.sin(lat), z + Math.cos(a) * r * d];
  });
}
// Closed shallow relief following the actual head surface.
function medallion(front, cx, cy, rx, ry, depth, edge = 0.008) {
  const layers = 16;
  return rings(layers, 56, (i, a) => {
    const u = (i / layers - 0.5) * Math.PI,
      r = Math.cos(u);
    let x = cx + rx * r * Math.cos(a),
      y = cy + ry * r * Math.sin(a);
    return [x, y, front(x, y) + edge + (u < 0 ? 0.014 : depth) * Math.sin(u)];
  });
}
// The rounded double curve is a single solid stroke with hemispherical ends.
function smile(front) {
  const arc = new CubicBezierCurve3(
    V(-0.093, 0.016, 0),
    V(-0.112, -0.055, 0),
    V(-0.048, -0.056, 0),
    V(-0.017, -0.012, 0),
  );
  let xy = arc.getPoints(15);
  xy.push(V(-0.009, -0.005, 0), V(0, -0.003, 0), V(0.009, -0.005, 0));
  xy.push(
    ...xy
      .slice(0, 16)
      .reverse()
      .map((v) => V(-v.x, v.y, 0)),
  );
  const path = xy.map(({ x, y }) => V(x, y + 1.219, front(x, y + 1.219) + 0.011));
  let ringspec = [],
    radius = 0.0186;
  path.forEach((p, i) => {
    const t = path[Math.min(i + 1, path.length - 1)]
      .clone()
      .sub(path[Math.max(i - 1, 0)])
      .normalize();
    const n = V(0, 0, 1).cross(t).normalize(),
      b = t.clone().cross(n).normalize();
    for (let k = i === 0 ? -6 : 0; k <= (i === path.length - 1 ? 6 : 0); k++) {
      let a = (k * Math.PI) / 12;
      ringspec.push([p.clone().addScaledVector(t, Math.sin(a) * radius), n, b, radius * Math.cos(a)]);
    }
  });
  return rings(ringspec.length - 1, 20, (i, a) => {
    let [p, n, b, r] = ringspec[i];
    return p
      .clone()
      .addScaledVector(n, r * Math.cos(a))
      .addScaledVector(b, r * Math.sin(a))
      .toArray();
  });
}
function earCup() {
  const sections = [
    [0, -0.169],
    [0.076, -0.161],
    [0.159, -0.134],
    [0.218, -0.082],
    [0.245, -0.029],
    [0.25, 0.021],
    [0.244, 0.071],
    [0.218, 0.114],
    [0.19, 0.135],
    [0.167, 0.133],
    [0.15, 0.113],
    [0.131, 0.085],
    [0.086, 0.054],
    [0, 0.043],
  ];
  const layers = smoothProfile(
    sections.map(([r, z]) => [z, r]),
    3,
  );
  return rings(layers.length - 1, 64, (i, a) => {
    let [z, r] = layers[i];
    return [r * Math.cos(a), r * Math.sin(a), z];
  });
}
const skull = [
  [0.693, 0, 0],
  [0.696, 0.31, 0.33],
  [0.709, 0.568, 0.57],
  [0.743, 0.755, 0.716],
  [0.783, 0.854, 0.789],
  [0.842, 0.925, 0.857],
  [0.921, 0.982, 0.936],
  [1.035, 1.008, 0.975, 0.002],
  [1.129, 1.005, 0.989, 0.004],
  [1.225, 0.983, 0.997, 0.004],
  [1.339, 1.002, 1.001, 0.002],
  [1.48, 1.004, 1],
  [1.625, 0.982, 0.982],
  [1.78, 0.934, 0.929],
  [1.945, 0.846, 0.843],
  [2.082, 0.735, 0.731],
  [2.19, 0.612, 0.61],
  [2.281, 0.464, 0.461],
  [2.343, 0.312, 0.309],
  [2.38, 0.164, 0.161],
  [2.393, 0, 0],
];
export function makeBear(kind) {
  if (!['yier', 'bubu'].includes(kind)) throw Error('Unknown sculpture');
  const panda = kind === 'yier',
    coat = panda ? 'ivory' : 'toffee',
    bear = new Group();
  bear.name = kind;
  const finishes = {};
  function part(name, g, tone = coat, roughness = 0.66) {
    const key = tone + '_' + Math.round(roughness * 100);
    if (!finishes[key]) {
      finishes[key] = new MeshStandardMaterial({ color: colors[tone], roughness, metalness: 0 });
      finishes[key].name = key;
    }
    const o = new Mesh(g, finishes[key]);
    o.name = kind + '_' + name;
    bear.add(o);
    return o;
  }
  const face = loft(skull, 128, 5);
  part('head', face.geo);
  const trunk = loft(
    [
      [0.006, 0, 0, -0.08],
      [0.008, 0.396, 0.39, -0.081],
      [0.018, 0.535, 0.494, -0.076],
      [0.049, 0.643, 0.572, -0.068],
      [0.116, 0.709, 0.629, -0.049],
      [0.229, 0.735, 0.661, -0.045],
      [0.368, 0.721, 0.648, -0.037],
      [0.532, 0.681, 0.608, -0.034],
      [0.756, 0.594, 0.529, -0.031],
      [0.901, 0.501, 0.423, 0],
      [0.97, 0.327, 0.296, 0],
      [0.986, 0, 0, 0],
    ],
    96,
  );
  part('body', trunk.geo);
  for (const s of [-1, 1]) {
    const k = s === -1 ? '_L' : '_R';
    if (panda) part('ear' + k, round(0.248, 0.249, 0.17, 0.687 * s, 2.235, -0.045, 64), 'cocoa');
    else {
      let ear = part('ear' + k, earCup());
      ear.position.set(s * 0.688, 2.226, -0.037);
      ear.rotation.y = s * 0.29;
      ear.rotation.x = -0.13;
      const inner = part('ear_inlay' + k, round(0.155, 0.155, 0.043, 0, 0, 0.064, 48), 'cocoa', 0.79);
      ear.add(inner);
    }
    part(
      'eye' + k,
      medallion(face.front, s * 0.395, 1.283, 0.0945, 0.0955, 0.033, 0.005),
      'cocoa',
      0.27,
    );
    part(
      'blush' + k,
      medallion(face.front, s * 0.692, 1.05, 0.187, 0.185, 0.0045, 0.004),
      panda ? 'rose' : 'apricot',
      0.76,
    );
    const arm = loft(
      [
        [0.001, 0, 0, 0.593, s * 0.231],
        [0.015, 0.088, 0.088, 0.591, s * 0.231],
        [0.051, 0.146, 0.143, 0.586, s * 0.231],
        [0.116, 0.184, 0.175, 0.575, s * 0.232],
        [0.19, 0.193, 0.178, 0.539, s * 0.237],
        [0.263, 0.183, 0.166, 0.489, s * 0.243],
        [0.35, 0.17, 0.149, 0.428, s * 0.253],
        [0.445, 0.157, 0.133, 0.346, s * 0.261],
        [0.506, 0.104, 0.094, 0.312, s * 0.269],
        [0.548, 0, 0, 0.306, s * 0.272],
      ],
      64,
      5,
    );
    part('forepaw' + k, arm.geo);
    const foot = loft(
      [
        [0, 0, 0, 0.374, s * 0.74],
        [0.008, 0.082, 0.091, 0.373, s * 0.742],
        [0.035, 0.137, 0.163, 0.374, s * 0.739],
        [0.093, 0.179, 0.205, 0.373, s * 0.728],
        [0.179, 0.19, 0.223, 0.362, s * 0.713],
        [0.261, 0.183, 0.206, 0.335, s * 0.691],
        [0.335, 0.143, 0.157, 0.31, s * 0.674],
        [0.383, 0.084, 0.093, 0.29, s * 0.659],
        [0.4, 0, 0, 0.278, s * 0.643],
      ],
      64,
    );
    part('foot' + k, foot.geo, panda ? 'cocoa' : coat);
    if (panda) {
      const loop = part('bow' + k, round(0.087, 0.123, 0.063, 0, 0, 0, 40), 'cocoa', 0.59);
      loop.position.set(s * 0.079, 0.58, 0.565);
      loop.rotation.z = s * 0.55;
    }
  }
  part('mouth', smile(face.front), 'cocoa', 0.54);
  if (panda) {
    part(
      'collar',
      loft(
        [
          [0.622, 0, 0],
          [0.63, 0.45, 0.438],
          [0.646, 0.567, 0.519],
          [0.677, 0.62, 0.57],
          [0.723, 0.65, 0.606],
          [0.763, 0.604, 0.549],
          [0.792, 0.45, 0.432],
          [0.796, 0, 0],
        ],
        96,
        3,
      ).geo,
      'cocoa',
    );
    part('knot', round(0.068, 0.059, 0.06, 0, 0.634, 0.577, 40), 'cocoa', 0.55);
  }
  part('tail', round(0.18, 0.181, 0.19, 0, 0.279, -0.746, 48));
  return bear;
}
