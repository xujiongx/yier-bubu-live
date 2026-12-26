import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { contour, mesh } from './pure-geometry.js';

const sides = 24;
const shoulderRings = 5,
  cuffEnd = 5;
export function armRadius(t) {
  return t <= cuffEnd / 12 ? 0.17 + 0.017 * Math.sin(2 * Math.PI * t) : 0.158 + 0.012 * t * t;
}
const sections = [];
// A rounded shoulder and palm cap either end of the curved forearm.
for (let j = -shoulderRings; j < 0; j++) {
  const a = (j * Math.PI) / (2 * shoulderRings);
  sections.push([0, armRadius(0), Math.cos(a), Math.sin(a)]);
}
for (let j = 0; j <= 12; j++) sections.push([j / 12, armRadius(j / 12), 1, 0]);
for (let j = 1; j <= 6; j++) {
  const a = (j * Math.PI) / 12;
  sections.push([1, armRadius(1), Math.cos(a), Math.sin(a)]);
}
const circle = Array.from({ length: sides }, (_, i) => {
  const a = (i * Math.PI * 2) / sides;
  return [Math.cos(a), Math.sin(a)];
});

export function makePaw(parent, fur, side, { shirt, fabric }) {
  const geometry = new BufferGeometry();
  const vertices = new Float32BufferAttribute(new Float32Array(sections.length * sides * 3), 3);
  const normals = new Float32BufferAttribute(new Float32Array(vertices.array.length), 3);
  const indices = [];
  for (let j = 1; j < sections.length; j++) {
    for (let k = 0; k < sides; k++) {
      const a = (j - 1) * sides + k,
        b = (j - 1) * sides + ((k + 1) % sides);
      indices.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  geometry.setAttribute('position', vertices);
  geometry.setAttribute('normal', normals);
  geometry.setIndex(indices);
  // Sleeve, piping and paw share the same rings, including at the elbow.
  const cuff = shoulderRings + cuffEnd - 1;
  const row = sides * 6;
  geometry.addGroup(0, cuff * row, 0);
  geometry.addGroup(cuff * row, row, 1);
  geometry.addGroup((cuff + 1) * row, indices.length - (cuff + 1) * row, 2);
  const paw = contour(mesh(parent, geometry, fur), 0.023);
  paw.material = [shirt, fabric, fur];
  paw.name = side < 0 ? '左爪' : '右爪';
  const shoulder = new Vector3(),
    palm = new Vector3(),
    bend = new Vector3();
  const center = new Vector3(),
    tangent = new Vector3(),
    u = new Vector3(),
    v = new Vector3();
  const normal = new Vector3();

  // Keep the palm round, even if a gesture needs a long reach. The midpoint
  // bends around the belly or under the chin without a gap at the elbow.
  function draw() {
    let i = 0;
    for (const [t, radius, radial, axial] of sections) {
      center.lerpVectors(shoulder, palm, t).addScaledVector(bend, 4 * t * (1 - t));
      tangent
        .subVectors(palm, shoulder)
        .addScaledVector(bend, 4 - 8 * t)
        .normalize();
      if (i === 0) u.set(1, 0, 0);
      if (Math.abs(u.dot(tangent)) > 0.99) u.set(0, 1, 0);
      v.crossVectors(tangent, u).normalize();
      u.crossVectors(v, tangent);
      for (const [x, y] of circle) {
        normal
          .copy(u)
          .multiplyScalar(x * radial)
          .addScaledVector(v, y * radial)
          .addScaledVector(tangent, axial);
        normals.setXYZ(i, normal.x, normal.y, normal.z);
        vertices.setXYZ(
          i++,
          center.x + radius * normal.x,
          center.y + radius * normal.y,
          center.z + radius * normal.z,
        );
      }
    }
    vertices.needsUpdate = normals.needsUpdate = true;
    geometry.computeBoundingSphere();
  }
  return { side, shoulder, palm, bend, draw };
}
