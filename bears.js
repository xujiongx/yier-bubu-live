import {
  CatmullRomCurve3,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { makeBear } from './sculpt.js';

const cocoa = new MeshBasicMaterial({ color: 0x48241c, side: DoubleSide });
const tonguePaint = new MeshBasicMaterial({ color: 0xee776f, side: DoubleSide });

function ellipse(parent, name, color, position, scale) {
  const mesh = new Mesh(new SphereGeometry(1, 24, 16), color);
  mesh.name = name;
  mesh.position.copy(position);
  mesh.scale.copy(scale);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

function curve(parent, name, points, radius = 0.014) {
  const path = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  const mesh = new Mesh(new TubeGeometry(path, 14, radius, 7, false), cocoa);
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

function partPivot(parent, name, x, y, z, part) {
  const node = new Group();
  node.name = name;
  node.position.set(x, y, z);
  parent.add(node);
  if (part) node.attach(part);
  return node;
}

function usePart(parts, kind, name) {
  const key = kind + '_' + name;
  const mesh = parts.get(key);
  if (!mesh) throw new Error('Missing sculpture part ' + key);
  parts.delete(key);
  return mesh;
}

function faceEye(head, parts, kind, s, suffix) {
  const x = s * 0.395;
  const y = 1.283;
  const z = 0.92;
  const eye = partPivot(head, 'Eye' + suffix, x, y - 1.337, z, usePart(parts, kind, 'eye' + suffix));
  const happy = partPivot(head, 'HappyEye' + suffix, x, y - 1.337, z + 0.005);
  curve(
    happy,
    'HappyEyeLine' + suffix,
    [
      [-0.067, -0.002, 0.088],
      [-0.038, 0.024, 0.088],
      [0, 0.031, 0.088],
      [0.038, 0.024, 0.088],
      [0.067, -0.002, 0.088],
    ],
    0.012,
  );
  happy.scale.setScalar(0.0001);

  const closed = partPivot(head, 'ClosedEye' + suffix, x, y - 1.337, z + 0.007);
  curve(
    closed,
    'ClosedEyeLine' + suffix,
    [
      [-0.069, 0.007, 0.09],
      [-0.036, -0.009, 0.09],
      [0, -0.013, 0.09],
      [0.036, -0.009, 0.09],
      [0.069, 0.007, 0.09],
    ],
    0.012,
  );
  closed.scale.setScalar(0.0001);

  const brow = partPivot(head, 'Brow' + suffix, x, 1.487 - 1.337, z - 0.024);
  curve(
    brow,
    'BrowLine' + suffix,
    [
      [-0.067, -0.009, 0.078],
      [-0.034, 0, 0.079],
      [0.012, 0.006, 0.078],
      [0.065, 0.002, 0.074],
    ],
    0.014,
  );
  brow.scale.setScalar(0.0001);

  const cheek = partPivot(
    head,
    'Blush' + suffix,
    s * 0.692,
    1.05 - 1.337,
    0.66,
    usePart(parts, kind, 'blush' + suffix),
  );
  return { eye, happy, closed, brow, cheek };
}

/**
 * Build the rig API expected by motion.js.
 * Moving sculpture meshes below pivots preserves their authored world pose.
 */
export function bear(index) {
  const kind = index ? 'bubu' : 'yier';
  const model = makeBear(kind);
  model.name = index ? 'Bubu' : 'Yier';
  const p = new Group();
  p.name = 'TorsoPivot';
  const authored = [...model.children];
  model.add(p);
  for (const part of authored) p.attach(part);

  const parts = new Map(p.children.filter((o) => o.isMesh).map((o) => [o.name, o]));
  const head = new Group();
  head.name = 'Head';
  head.position.set(0, 1.337, 0);
  p.add(head);
  head.attach(usePart(parts, kind, 'head'));

  const arms = [],
    feet = [],
    ears = [],
    eyes = [],
    happy = [],
    closed = [],
    eyebrows = [],
    cheeks = [];
  for (let j = 0; j < 2; j++) {
    const s = j ? 1 : -1;
    const suffix = j ? '_R' : '_L';
    ears.push(
      partPivot(
        head,
        'EarPivot' + suffix,
        s * 0.687,
        2.235 - 1.337,
        -0.045,
        usePart(parts, kind, 'ear' + suffix),
      ),
    );
    const face = faceEye(head, parts, kind, s, suffix);
    eyes.push(face.eye);
    happy.push(face.happy);
    closed.push(face.closed);
    eyebrows.push(face.brow);
    cheeks.push(face.cheek);
    arms.push(
      partPivot(
        p,
        j ? 'ArmR' : 'ArmL',
        s * 0.379,
        0.723,
        0,
        usePart(parts, kind, 'forepaw' + suffix),
      ),
    );
    feet.push(
      partPivot(
        p,
        j ? 'FootR' : 'FootL',
        s * 0.244,
        0.179,
        0.093,
        usePart(parts, kind, 'foot' + suffix),
      ),
    );
  }

  const smile = partPivot(
    head,
    'Smile',
    0,
    1.21 - 1.337,
    1.01,
    usePart(parts, kind, 'mouth'),
  );
  const open = partPivot(head, 'MouthOpen', 0, 1.16 - 1.337, 1.016);
  ellipse(open, 'MouthCavity', cocoa, new Vector3(0, 0, 0.068), new Vector3(0.119, 0.079, 0.025));
  const tongue = new Group();
  tongue.name = 'Tongue';
  tongue.position.set(0, -0.046, 0.087);
  open.add(tongue);
  ellipse(
    tongue,
    'TongueShape',
    tonguePaint,
    new Vector3(0, 0, 0),
    new Vector3(0.068, 0.027, 0.012),
  );
  open.scale.setScalar(0.0001);
  tongue.scale.setScalar(0.0001);

  const pout = partPivot(head, 'PoutMouth', 0, 1.205 - 1.337, 1.028);
  curve(
    pout,
    'PoutLine',
    [
      [-0.057, 0.022, 0.071],
      [-0.032, -0.002, 0.076],
      [0, -0.009, 0.078],
      [0.032, -0.002, 0.076],
      [0.057, 0.022, 0.071],
    ],
    0.014,
  );
  pout.scale.setScalar(0.0001);

  let prop;
  if (!index) {
    prop = partPivot(p, 'Accessory', 0, 0.634, 0.577, usePart(parts, kind, 'knot'));
  } else {
    prop = new Group();
    prop.name = 'Accessory';
    prop.position.set(0, 0.634, 0.577);
    p.add(prop);
  }

  // Torso, tail, and collar or paw bows remain fixed parts of the sculpture.
  for (const part of parts.values()) p.attach(part);
  return {
    model,
    p,
    head,
    arms,
    feet,
    ears,
    prop,
    eyes,
    expression: { happy, closed, eyebrows, cheeks, smile, open, tongue, pout },
  };
}
