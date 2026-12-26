import { MathUtils, Vector3 } from 'three';
import { durations } from './code-actors.js';
import { drinkTea, embrace } from './pair-motion.js';
import { lounge, respond } from './responses.js';

const { abs, cos, sin, PI } = Math;
const { lerp, smoothstep } = MathUtils;
const TAU = 2 * PI;
const target = new Vector3();

function face(b, pose, clock, speech) {
  const distance = abs(((clock + 1.39 * b.index) % 4.241) - 4.03);
  const blink = 1 - smoothstep(distance, 0, 0.114);
  for (const [i, eye] of b.eyes.entries()) {
    const shut = pose.eyes === 'opened' && (blink > 0.83 || pose.wink === i);
    const lid = shut ? 'closed' : pose.eyes;
    eye.opened.scale.y = 1 - 0.9 * blink;
    for (const key in eye) eye[key].visible = key === lid;
  }
  b.flush.visible = pose.flush;
  b.brows.visible = pose.mouth === 'frown';

  // Only the speaker changes mouth shape. A raised cup keeps the lips on the rim.
  let mouth = pose.mouth;
  if (speech && mouth !== 'sip') {
    const { open, time } = speech;
    const round = open > 0.13 && open < 0.75 && sin(12.5 * time) > 0.8;
    mouth = open < 0.085 ? (b.brows.visible ? 'frown' : 'smile') : round ? 'pout' : 'mouth';
    const height = 0.33 + 0.78 * open;
    b.mouth.scale.set(0.83 + 0.22 * open, height, 1);
    b.mouth.position.set(0, 0.589 * (1 - height), 0.004);
  } else {
    b.mouth.scale.setScalar(1);
    b.mouth.position.set(0, 0, 0);
  }
  for (const key of ['mouth', 'smile', 'sip', 'roundMouth', 'frown', 'pout'])
    b[key].visible = key === mouth;
}

function effects(b, p, phase) {
  b.sparkles.visible = p.flash > 0;
  if (b.sparkles.visible) {
    b.sparkles.children.forEach((star, i) => {
      const side = i - 1;
      star.position.set(
        side * (0.29 + p.flash * 0.13),
        (side ? 0.71 : 1.06) + 0.04 * p.flash,
        1.139,
      );
      star.rotation.z = 0.54 * side + 0.3 * p.flash;
      star.scale.setScalar((side ? 0.075 : 0.094) * p.flash);
    });
  }
  b.effects.visible = p.hearts > 0;
  if (b.effects.visible) {
    b.hearts.forEach((heart, i) => {
      const rise = (phase * 2 + i / 3) % 1;
      const side = b.white ? -1 : 1;
      heart.position.set(side * (0.77 + 0.11 * sin(rise * TAU)), 2.82 + 0.63 * rise, 0.33);
      heart.rotation.z = -side * 0.2;
      heart.scale.setScalar(0.12 * p.hearts * sin(PI * rise));
      heart.castShadow = false;
    });
  }
}

function legs(b, p) {
  const { seat, stride, lift, step } = p;
  for (const [j, leg] of b.legs.entries()) {
    const { side, hip, thigh, foot } = leg;
    const up = j === lift ? step : 0;
    hip.position.set(
      side * lerp(0.345, 0.616, seat),
      0.435 - 0.103 * seat + 0.05 * up,
      (b.white ? 0.471 : 0.327) * seat,
    );
    hip.rotation.z = side * (0.041 + 0.204 * p.hop + 0.17 * seat + 0.13 * up);
    thigh.scale.set(lerp(0.192, 0.179, seat), 0.209 - 0.036 * seat, 0.225 + 0.041 * seat);
    thigh.position.set(-side * 0.054 * seat, -0.123, -0.047 * seat + 0.079 * side * stride);
    foot.rotation.x = -0.27 * seat - 0.23 * side * stride - 0.37 * up;
    foot.position.set(
      side * 0.066 * seat,
      -0.236 + 0.095 * seat + 0.07 * up,
      0.039 + 0.219 * seat + 0.2 * side * stride + 0.115 * up,
    );
    foot.scale.set(lerp(0.88, 0.82, seat), 1, 1 - 0.16 * seat);
    if (p.tag === 'Sofa') {
      // Let the paws dangle over the cushion without widening the stance.
      hip.position.x -= side * 0.211 * seat;
      foot.position.y -= 0.142 * seat;
      foot.rotation.x += 0.29 * seat;
    }
  }
}

function solo(b, p, tag, phase, reduced) {
  const side = b.white ? -1 : 1;
  const angle = TAU * phase;
  const pulse = reduced ? 0 : sin(angle);
  const beat = reduced ? 0 : sin(2 * angle);
  const strength = smoothstep(Math.min(phase, 1 - phase), 0, 0.16);
  const outer = b.arms[b.index];
  switch (tag) {
    case 'Wave': {
      const k = reduced ? 0 : sin(angle * 1.53);
      const l = reduced ? 0 : sin(angle * 0.764);
      p.tilt = (side * 0.072 + 0.028 * l) * strength;
      p.roll = -0.018 * side * strength;
      p.nod = -0.038 + 0.042 * l;
      p.hop = reduced ? 0 : 0.028 * (1 + l) * strength;
      if (l > 0.82 && k < -0.24) p.wink = b.index;
      p.mouth = 'mouth';
      target.set(side * (0.948 - 0.056 * k), 0.267 + 0.348 * k, 0.213 + 0.072 * l).normalize();
      outer.shoulder.y = lerp(outer.shoulder.y, 0.944 - 0.045 * target.y, strength);
      outer.shoulder.z = lerp(outer.shoulder.z, 0.127, strength);
      outer.palm.lerp(target.multiplyScalar(0.507 * 1.075).add(outer.shoulder), strength);
      outer.bend.set(side * 0.045 * strength, -0.045 * strength, 0);
      break;
    }
    case 'Dance': {
      const sway = reduced ? 0.17 : pulse;
      p.rock = 0.164 * sway;
      p.roll = 0.075 * sway;
      p.tilt = -0.17 * sway;
      p.hop = 0.102 * sway * sway;
      p.lift = sway > 0 ? 1 : 0;
      p.step = abs(sway);
      p.mouth = 'mouth';
      if (abs(sway) > 0.76) p.eyes = 'closed';
      for (const arm of b.arms) {
        arm.shoulder.y -= 0.052;
        const s = arm.side;
        const inner = s !== side;
        arm.palm.set(s * (inner ? 0.866 : 1.064), 0.705 + 0.233 * sway * s, inner ? 0.62 : 0.377);
        arm.bend.y = -0.063;
      }
      break;
    }
    case 'Walk': {
      const stride = reduced ? 0.18 : sin(5 * angle) * strength;
      p.stride = stride;
      p.lift = cos(5 * angle) > 0 ? 1 : 0;
      p.step = reduced ? 0 : abs(cos(5 * angle)) * strength * 0.69;
      p.roll = 0.038 * stride;
      p.tilt = -0.055 * stride;
      p.mouth = 'mouth';
      for (const arm of b.arms) {
        arm.palm.set(
          arm.side * 0.742,
          0.558 + 0.152 * stride ** 2,
          0.231 - 0.394 * stride * arm.side,
        );
      }
      break;
    }
    case 'Cheer': {
      const clap = reduced ? 1 : smoothstep(0.5 - 0.5 * cos(3 * angle), 0.02, 0.92);
      p.eyes = 'closed';
      p.mouth = 'mouth';
      p.flash = reduced ? 0 : smoothstep(clap, 0.76, 1);
      p.nod = 0.048 * clap;
      p.hop = reduced ? 0 : 0.043 * (1 - clap);
      for (const { side: s, shoulder, palm, bend } of b.arms) {
        shoulder.set(s * 0.476, 0.881, 0.315);
        palm.set(s * (0.625 - 0.455 * clap), 0.792, 0.877 + 0.061 * clap);
        bend.set(s * 0.057, -0.072, 0.055);
      }
      break;
    }
    case 'Shy': {
      p.tilt = side * 0.084 * pulse;
      p.nod = 0.07 + 0.034 * pulse;
      p.flush = true;
      p.hearts = reduced ? 0 : 1;
      p.eyes = pulse > 0.72 ? 'squeeze' : 'opened';
      for (const { side: s, shoulder, palm, bend } of b.arms) {
        shoulder.set(s * 0.473, 0.835, 0.33);
        palm.set(s * (0.329 + 0.024 * beat), 1.128 + 0.041 * s * beat, 1.151);
        bend.set(s * 0.089, -0.138, 0.136);
      }
      break;
    }
    case 'Wow': {
      const startle = reduced
        ? 0
        : smoothstep(phase, 0, 0.105) * (1 - smoothstep(phase, 0.105, 0.28));
      p.hop = 0.142 * startle;
      p.nod = -0.058 - 0.083 * startle;
      p.eyes = 'wide';
      p.mouth = 'roundMouth';
      for (const { side: s, palm } of b.arms) palm.set(0.715 * s, 0.933 + 0.116 * startle, 0.736);
      break;
    }
    case 'Nap': {
      p.tilt = -side * 0.119;
      p.nod = 0.125 + 0.052 * pulse;
      p.eyes = 'asleep';
      for (const { side: s, shoulder, palm } of b.arms) {
        shoulder.set(s * 0.479, 0.803, 0.296);
        palm.set(s * 0.218, 0.57, 0.742);
      }
      break;
    }
    case 'Stretch': {
      const raised = reduced ? 1 : smoothstep(Math.min(phase, 1 - phase), 0, 0.31);
      p.nod = -0.132 * raised;
      p.tilt = 0.055 * pulse;
      p.eyes = raised > 0.26 ? 'squeeze' : 'asleep';
      if (raised > 0.3) p.mouth = 'roundMouth';
      for (const { side: s, shoulder, palm, bend } of b.arms) {
        shoulder.set(s * 0.554, 0.903, 0.244);
        const inner = s !== side;
        palm.lerp(
          target.set(s * (inner ? 0.854 : 1.169), 1.365 + 0.044 * beat, inner ? 1.045 : 0.623),
          raised,
        );
        bend.set(0.082 * s * raised, -0.117 * raised, 0.155 * raised);
      }
      break;
    }
    case 'Pout': {
      p.mouth = 'frown';
      p.tilt = 0.042 * beat;
      p.yaw = side * (0.117 + 0.058 * pulse);
      p.nod = 0.038 * beat;
      p.flush = true;
      for (const { side: s, shoulder, palm, bend } of b.arms) {
        shoulder.set(s * 0.533, 0.856, 0.24);
        palm.set(s * 0.557, 0.609 + 0.025 * beat, 0.494);
        bend.set(s * 0.132, -0.014, 0.035);
      }
      break;
    }
  }
}

export function pose(b, tag, elapsed, clock, reduced, pair, cup, home, speech, reaction) {
  // Only blend free gestures. The paired actions already animate their own
  // contact and release, so their timing must stay locked to the props.
  if (b.lastPose && b.lastPose.tag !== tag && !reduced) {
    b.transition = {
      start: clock,
      pose: b.lastPose,
      arms: b.arms.map(({ shoulder, palm, bend }) => ({
        shoulder: shoulder.clone(),
        palm: palm.clone(),
        bend: bend.clone(),
      })),
    };
  }
  const breath = reduced ? 0 : sin(2.41 * clock + b.index * 1.08);
  const phase = tag === 'Idle' ? 0 : (elapsed / durations[tag]) % 1;
  const seat =
    pair.sofa?.seat ??
    (tag === 'Tea' ? smoothstep(Math.min(elapsed, durations.Tea - elapsed), 0, 0.6) : 0);
  const drop = lerp(0.038, 0.15, seat);
  b.body.scale.set(1 + 0.104 * seat, 1 - 0.184 * seat, 1 + 0.17 * seat);
  b.body.position.y = -b.spine.position.y - drop;
  b.tail.position.z = -0.588 + 0.108 * (pair.sofa?.seat ?? 0);
  const p = {
    tag,
    tilt: (b.white ? 0.027 : -0.027) + breath * 0.019,
    nod: -0.028 + 0.016 * breath,
    yaw: 0,
    roll: 0,
    rock: 0,
    hop: 0,
    step: 0,
    stride: 0,
    lift: -1,
    offset: 0,
    headDepth: 1,
    neckHeight: b.body.scale.y * (lerp(1.344, 1.407, seat) + 0.008 * breath) - drop,
    seat,
    wink: -1,
    mouth: 'smile',
    eyes: 'opened',
    flash: 0,
    flush: false,
    hearts: 0,
  };
  for (const { side, shoulder, palm, bend } of b.arms) {
    shoulder.set(side * 0.574, 1.004 - drop, 0.173);
    palm.set(side * ((b.white ? 0.704 : 0.658) + 0.009 * breath), 0.59, b.white ? 0.34 : 0.23);
    bend.set(side * 0.026, 0, 0);
  }
  if (tag === 'Tea') drinkTea(b, p, elapsed, cup, home, reduced);
  else if (tag === 'Hug') embrace(b, p, pair);
  else if (tag === 'Sofa') lounge(b, p, pair.sofa, reduced);
  else solo(b, p, tag, phase, reduced);
  if (reaction) respond(b, p, reaction, clock, reduced);
  if (b.transition) {
    const from = b.transition;
    const weight = 1 - smoothstep(clock - from.start, 0, 0.16);
    if (weight > 0 && ((tag !== 'Hug' && tag !== 'Tea') || elapsed < 0.16)) {
      for (const key of ['tilt', 'nod', 'yaw', 'roll', 'rock', 'hop', 'stride']) {
        p[key] = lerp(p[key], from.pose[key], weight);
      }
      for (const [i, arm] of b.arms.entries()) {
        arm.shoulder.lerp(from.arms[i].shoulder, weight);
        arm.palm.lerp(from.arms[i].palm, weight);
        arm.bend.lerp(from.arms[i].bend, weight);
      }
    } else b.transition = null;
  }
  b.lastPose = p;
  face(b, p, clock, speech);
  effects(b, p, phase);
  legs(b, p);
  b.spine.rotation.set(0, p.rock, p.roll, 'YXZ');
  b.bounce.position.y = p.hop;
  b.neck.scale.z = p.headDepth;
  const side = b.white ? -1 : 1;
  b.neck.position.set(
    side * p.offset * cos(pair.turn),
    p.neckHeight - b.spine.position.y,
    -p.offset * sin(pair.turn),
  );
  b.neck.rotation.set(p.nod, p.yaw, p.tilt, 'YXZ');
  for (const [i, arm] of b.arms.entries()) {
    const flick = 0.21 * p.hop + 0.015 * breath;
    b.ears[i].rotation.z = arm.side * flick;
    b.ears[i].scale.y = 1 + 0.58 * flick;
    arm.draw();
  }
  return p.hop;
}
