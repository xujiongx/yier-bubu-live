import { MathUtils, Vector3 } from 'three';
import { durations } from './code-actors.js';

const { sin, cos, PI } = Math;
const { lerp, smoothstep } = MathUtils;
const front = 0.35;
const centerX = -0.397,
  centerZ = 0.669;
const point = new Vector3();

// Walk into a staggered hug. The line between the two waists turns as they
// step in, so the near bear can turn its back and nestle against the other.
export function placePair(spots, t, reduced) {
  const edge = Math.min(t, durations.Hug - t);
  const hug = smoothstep(edge, 0.04, 1.03);
  const hold = smoothstep(edge, 0.62, 1.15);
  const cuddle = reduced ? 0 : hold * (1 - cos((t - 1.15) * 7)) * 0.5;
  const spacing = lerp(1.205, 0.665, hug) - 0.004 * cuddle;
  const turn = lerp(0.11, 1.39, hug);
  const axis = front + 0.608 * hug + 0.028 * cuddle;
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1;
    spots[i].position.set(
      centerX + side * spacing * cos(axis),
      0.098,
      centerZ - side * spacing * sin(axis),
    );
    spots[i].rotation.y = axis - side * turn;
  }
  return { hug, hold, cuddle, spacing, turn };
}

// Shoulder height and palm target in the rotating frame. The upper paws
// reach the shoulder blades, the lower paws clear the skirt and trousers.
const hugArms = [
  [
    // 一二
    { shoulderY: 0.728, x: 1.029, y: 0.49, z: 0.781, bendY: -0.132 },
    { shoulderY: 0.876, x: 1.029, y: 0.944, z: -0.744, bendY: -0.013 },
  ],
  [
    // 布布
    { shoulderY: 0.668, x: 1.029, y: 0.54, z: -0.843, bendY: -0.106 },
    { shoulderY: 0.876, x: 1.117, y: 1.007, z: 0.746, bendY: -0.054 },
  ],
];

export function embrace(b, pose, pair) {
  const { hug, hold, cuddle, spacing, turn } = pair;
  const side = b.white ? -1 : 1;
  const reach = smoothstep(hug, 0.08, 0.98);
  pose.nod = 0.025 * hug + 0.027 * cuddle;
  pose.tilt = side * (0.055 + 0.02 * cuddle) * hug;
  // Both turn their faces past the opposite shoulder, cheek to cheek.
  pose.yaw = (b.white ? 0.42 : 0.853) * hug;
  // Compress the plush cheeks as the hug settles, keeping the chin over the collar.
  pose.headDepth = 1 - 0.13 * hold;
  pose.offset = lerp(1.205, 1.065, hug) - 0.087 * hold - spacing;
  pose.eyes = hold > 0.15 ? 'closed' : 'opened';
  pose.mouth = hold > 0.15 ? 'smile' : 'mouth';
  pose.flush = hold > 0.15;
  pose.step = sin(hug * PI);
  pose.lift = 1 - b.index;
  // Targets are expressed in the moving pair frame, then transformed
  // back to shoulder space. The nearer arms wrap in opposite directions.
  const angle = side * turn;
  function aim(v, x, y, z) {
    point.set(-side * x, y, z).applyAxisAngle(up, angle);
    v.lerp(point, reach);
  }
  for (const [i, arm] of b.arms.entries()) {
    const { shoulderY, x, y, z, bendY } = hugArms[b.index][i];
    const layer = Math.sign(z);
    aim(arm.shoulder, 0.14, shoulderY, layer * 0.55);
    aim(arm.palm, x + 0.012 * cuddle, y, z);
    aim(arm.bend, -0.036, bendY, layer * 0.117);
    // Separate the upper and lower paws before crossing the midline.
    arm.palm.y += (i === 1 ? 0.14 : -0.07) * sin(reach * PI);
  }
}
const up = new Vector3(0, 1, 0),
  right = new Vector3(1, 0, 0);

// Slide the tea table around the outside of the rug before the paws reach
// for the cups. Lower its folding legs, keeping the tabletop and food rigid.
export function teaService({ table, fitLegs, saucers, cups }) {
  const origin = table.position.clone();
  const serve = new Vector3(centerX + sin(front) * 1.515, 0.098, centerZ + cos(front) * 1.515);
  const anchors = cups.map(() => new Vector3());
  return function placeTable(time) {
    const edge = Math.min(time, durations.Tea - time);
    const travel = smoothstep(edge, 0, 0.79);
    const lower = 0.36 * travel;
    table.position.lerpVectors(origin, serve, travel);
    table.position.z += 0.409 * sin(PI * travel);
    table.position.y -= lower;
    table.rotation.y = front * travel;
    fitLegs(lower);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      const at = anchors[i].set(side * (0.426 + 0.134 * travel), 0.826, -0.178 - 0.109 * travel);
      saucers[i].position.copy(at);
      at.applyAxisAngle(up, table.rotation.y).add(table.position);
      const cup = cups[i];
      cup.position.copy(at);
      cup.scale.setScalar(1.11);
      cup.rotation.set(0, table.rotation.y + (i ? 0 : -PI), 0, 'YXZ');
    }
    return anchors;
  };
}

// The rim pivots at the lips. The paws straddle the cup at its middle,
// with the handle turned out of the grip before the second paw arrives.
const rim = new Vector3(),
  base = new Vector3(),
  grip = new Vector3();
export function drinkTea(b, pose, time, cup, home, reduced) {
  const edge = Math.min(time, durations.Tea - time);
  const seat = smoothstep(edge, 0, 0.6);
  const reach = smoothstep(edge, 0.54, 0.91);
  const pickup = smoothstep(edge, 0.91, 1.38);
  const raise = smoothstep(edge, 1.345, 1.96);
  const sip = smoothstep(edge, 1.79, 2.12);
  const tip = sip * (reduced ? 0.13 : 0.28 + 0.038 * sin(time * 11));
  pose.seat = seat;
  pose.neckHeight -= 0.304 * seat;
  pose.nod = 0.035 * seat + 0.074 * raise - 0.042 * sip;
  pose.tilt = 0;
  pose.eyes = sip > 0.52 ? 'closed' : 'opened';
  pose.mouth = raise > 0.72 ? 'sip' : 'smile';
  const spot = b.root.parent;
  const scale = cup.scale.x;
  const angle = (pose.nod - tip) * raise;
  rim.set(0, 0.534 - 0.245 + sin(tip) * 0.153 * scale, 0.03 + 0.97 + 0.169 * scale * cos(tip));
  rim.applyAxisAngle(right, pose.nod);
  rim.y += pose.neckHeight;
  rim.y = lerp(0.754, rim.y, raise);
  rim.z = lerp(1.019, rim.z, raise) + 0.121 * sin(raise * PI);
  base
    .set(0, -0.246 * scale, 0)
    .applyAxisAngle(right, angle)
    .add(rim);
  point.copy(home).sub(spot.position).applyAxisAngle(up, -spot.rotation.y);
  base.lerp(point, 1 - pickup);
  base.y += 0.109 * sin(pickup * PI);
  cup.position.copy(base).applyAxisAngle(up, spot.rotation.y).add(spot.position);
  const handle = lerp(cup.rotation.y - spot.rotation.y, -PI / 2, reach);
  cup.quaternion.setFromAxisAngle(up, spot.rotation.y);
  cup.rotateX(angle);
  cup.rotateY(handle);

  // Grip near the top on the saucer so the paws clear the wood. Slide
  // down to the middle as the other paw comes in to support the cup.
  grip
    .set(0, lerp(0.168, 0.123, pickup) * scale, 0)
    .applyAxisAngle(right, angle)
    .add(base);
  for (const [i, arm] of b.arms.entries()) {
    const { side, shoulder, palm, bend } = arm;
    const inner = i !== b.index;
    const grasp = inner ? reach : smoothstep(pickup, 0, 0.78);
    shoulder.lerp(point.set(side * 0.512, 0.569, 0.37), seat);
    palm.lerp(point.set(side * 0.495, 0.531, 0.775), seat);
    palm.lerp(point.set(grip.x + side * lerp(0.345, 0.336, pickup), grip.y, grip.z), grasp);
    palm.y += (inner ? 0.107 : -0.045) * sin(grasp * PI);
    if (inner) palm.x += side * 0.17 * sin(grasp * PI);
    bend.set(
      side * 0.098 * grasp,
      (inner ? 0.038 : -0.05) * grasp * (1 - pickup) - 0.189 * raise,
      0.182 * raise,
    );
  }
}
