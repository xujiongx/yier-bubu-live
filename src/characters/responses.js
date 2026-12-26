import { MathUtils, Vector3 } from 'three';
import { durations } from './code-actors.js';

const { lerp, smoothstep } = MathUtils;
const { abs, cos, sin, PI } = Math;
const target = new Vector3();
export const settleTime = 1.9;

// Approach the front edge, spring up clear of the wood, then tuck the
// tail and sit. The same path runs backwards when they get up early.
export function approachSofa(spots, sofa, elapsed, reduced) {
  const edge = reduced ? settleTime : Math.min(elapsed, durations.Sofa - elapsed);
  const progress = smoothstep(edge, 0, 1.25);
  const rise = smoothstep(edge, 1.17, 1.61);
  const slide = smoothstep(edge, 1.37, 1.86);
  const seat = smoothstep(edge, 1.41, settleTime);
  const spring = sin(PI * smoothstep(edge, 1.17, settleTime));
  for (const [i, root] of spots.entries()) {
    const { position: pos, rotation } = root;
    const side = i ? 1 : -1;
    // Leave room for the pleats and tieback beside the left cushion.
    const x = sofa.position.x + 0.29 + side * 1.065;
    pos.x = lerp(pos.x, x + (1 - slide) * 0.15, progress);
    pos.z = lerp(pos.z, sofa.position.z + lerp(1.735, 0.67, slide), progress);
    // 一二 steps off the left edge of the rug on her way to the seat.
    if (!i) pos.y -= 0.09 * smoothstep(progress, 0.69, 0.98);
    pos.y = lerp(pos.y, sofa.position.y + 0.91, rise);
    rotation.y = lerp(rotation.y, 0.14 - 0.08 * side, progress);
  }
  return { progress, seat, spring, edge };
}

export function lounge(b, p, { progress, seat, spring, edge }, reduced) {
  const side = b.white ? -1 : 1;
  const walk = PI * 4 * progress;
  const stride = sin(walk);
  p.stride = -stride;
  p.lift = cos(walk) > 0 ? 0 : 1;
  p.step = 0.7 * abs(cos(walk)) * sin(PI * progress);
  p.hop = 0.22 * spring + 0.034 * stride ** 2;
  p.roll = 0.034 * stride;
  p.nod += 0.087 * seat - 0.081 * spring;
  p.tilt += 0.043 * side * seat;
  p.yaw += 0.23 * sin(PI * progress);
  if (spring > 0.4) p.mouth = 'mouth';
  if (seat > 0.91) p.eyes = !reduced && edge > 2.4 ? 'asleep' : 'closed';
  for (const { side: s, shoulder, palm, bend } of b.arms) {
    shoulder.lerp(target.set(s * 0.493, 0.622, 0.263), seat);
    palm.z += 0.26 * stride * s;
    palm.lerp(target.set(s * 0.324, 0.461, 0.829), seat);
    palm.x += s * 0.17 * spring;
    palm.y += 0.354 * spring;
    bend.set(s * (0.026 + 0.119 * seat), -0.071 * seat, 0.022 * seat);
  }
}

export const reactionLength = {
  happy: 1.42,
  look: 1.64,
  surprise: 1.2,
  sleepy: 2.38,
  taste: 1.56,
  jump: 1.12,
};

// Room interactions are silent overlays on free poses. They never move
// the cups or interrupt a conversation, a repeated gesture or a dance.
export function respond(b, p, { type, start }, clock, reduced) {
  const t = clock - start;
  const strength = smoothstep(Math.min(t, reactionLength[type] - t), 0, 0.22);
  const motion = reduced ? 0 : strength;
  const side = b.white ? -1 : 1;
  const resting = p.seat > 0;
  p.eyes = 'opened';
  switch (type) {
    case 'happy': {
      const clap = reduced ? 1 : 0.5 - 0.5 * cos(t * 13);
      p.eyes = 'closed';
      p.flush = true;
      p.mouth = 'mouth';
      p.nod += motion * 0.063 * clap;
      p.flash = motion * smoothstep(clap, 0.76, 1);
      for (const { side: s, palm, bend } of b.arms) {
        palm.lerp(target.set(s * (0.504 - 0.33 * clap), resting ? 0.555 : 0.759, 0.917), strength);
        bend.y -= 0.074 * strength;
      }
      break;
    }
    case 'look':
      p.tilt -= side * 0.124 * motion;
      p.yaw += motion * 0.18 * cos(t * 4.2);
      p.nod -= 0.163 * motion;
      p.eyes = 'wide';
      break;
    case 'surprise':
      p.eyes = 'wide';
      p.mouth = 'roundMouth';
      p.hop = resting ? 0 : 0.115 * motion * (1 - smoothstep(t, 0.2, 0.5));
      p.nod -= 0.068 * motion;
      for (const { side: s, palm } of b.arms)
        palm.lerp(target.set(0.686 * s, resting ? 0.685 : 0.94, 0.81), strength);
      break;
    case 'sleepy':
      p.eyes = 'asleep';
      p.tilt -= side * 0.09 * motion;
      p.nod += motion * (0.085 - 0.045 * cos(t * 6));
      if (t > 0.55 && t < 1.67) p.mouth = 'roundMouth';
      break;
    case 'taste': {
      const chew = cos((t - 0.38) * 20);
      p.flush = true;
      if (t < 0.38) p.mouth = 'mouth';
      else {
        p.eyes = 'closed';
        if (t < 1.24 && (reduced || chew > 0)) p.mouth = 'pout';
        p.nod += 0.042 * motion * (1 - chew);
      }
      break;
    }
    case 'jump': {
      const arc = 0.5 - 0.5 * cos((4 * PI * t) / reactionLength.jump);
      p.eyes = 'squeeze';
      p.mouth = 'mouth';
      p.hop = (resting ? 0.088 : 0.304) * arc * motion;
      for (const { side: s, palm } of b.arms) {
        const reach = resting && s !== side ? 0.779 : 0.889;
        palm.lerp(target.set(reach * s, (resting ? 0.57 : 0.82) + 0.25 * arc, 0.635), motion);
      }
      break;
    }
  }
}
