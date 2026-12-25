import { AnimationClip, QuaternionKeyframeTrack, VectorKeyframeTrack } from 'three';
import { bear } from './bears.js';
import { pi, smoothstep } from './shapes.js';
const tau = pi * 2,
  smooth = (t, a, b) => smoothstep(t, a, b);
const lengths = {
  Idle: 4.8,
  Wave: 1.8,
  Dance: 2.4,
  Hug: 3.6,
  Tea: 4.5,
  Walk: 0.8,
  Cheer: 2.4,
  Shy: 3,
  Wow: 2.2,
  Nap: 4.8,
  Stretch: 3.4,
  Pout: 2.8,
};
const show = (v) => Math.max(0.0001, v);

// Blink, smile, and yawn in face-local space so a gesture still reads as
// the character turns. Every property is sampled even during neutral clips.
function expression(rig, index, name, t, state) {
  const { happy, closed, eyebrows, cheeks, smile, open, tongue, pout } = rig.expression;
  const { close, wave, sip, cheer, shy, wow, nap, stretch, sulk, puff } = state;
  const blink = name === 'Idle' ? 1 - smooth(Math.abs(t - 1.8), 0.026, 0.132) : 0;
  const laugh = Math.max(cheer, smooth(close, 0.67, 0.94), shy);
  const drowsy = Math.max(smooth(sip, 0.7, 0.96), nap, smooth(stretch, 0.28, 0.89));
  const yawn = smooth(stretch, 0.34, 0.95);
  const grin = Math.max(cheer, wave * 0.84);
  const mouth = Math.max(wow, grin, yawn);
  const flush = 0.42 * shy + 0.25 * cheer + 0.18 * close + 0.14 * grin + 0.31 * puff;
  smile.scale.setScalar(show(1 - Math.max(mouth, sulk)));
  open.scale.set(show(mouth + grin * 0.26 - wow * 0.29), show(mouth + yawn * 0.13), show(mouth));
  tongue.scale.setScalar(show(Math.max(grin, 0.6 * yawn)));
  pout.scale.setScalar(show(sulk));
  for (let j = 0; j < 2; j++) {
    const s = j ? 1 : -1;
    const wink = j === index ? wave : 0;
    const joy = Math.max(wink, laugh);
    const visible = show(1 - Math.max(joy, drowsy));
    const width = 1 + 0.41 * wow;
    const height = 1 + 0.16 * wow - 0.28 * sulk - blink * 0.93;
    rig.eyes[j].scale.set(visible * width, visible * height, visible);
    happy[j].scale.setScalar(show(joy));
    closed[j].scale.setScalar(show(drowsy));
    eyebrows[j].scale.setScalar(show(Math.max(wow, sulk, 0.77 * yawn)));
    eyebrows[j].rotation.z = s * (0.41 * sulk - 0.15 * wow - 0.26 * yawn);
    eyebrows[j].position.y = 0.15 + wow * 0.024 - sulk * 0.045 - 0.035 * yawn;
    cheeks[j].scale.set(1 + flush, 1 + 1.5 * flush, 1 + 1.7 * puff);
  }
}

// Local poses only. Scene travel and shared props are kept out of the GLBs.
function pose(rig, index, name, t) {
  const { p, head, arms, feet, ears, prop } = rig;
  const duration = lengths[name],
    u = t / duration,
    phase = u * tau,
    edge = Math.min(t, duration - t);
  const close = name === 'Hug' ? smooth(edge, 0.02, 0.84) : 0;
  const reach = name === 'Tea' ? smooth(edge, 0.13, 1.04) : 0;
  const sip = name === 'Tea' ? smooth(edge, 1.12, 1.8) : 0;
  const wave = name === 'Wave' ? smooth(edge, 0.02, 0.42) : 0;
  const envelope = (clip, end) => (name === clip ? smooth(edge, 0.03, end) : 0);
  const cheer = envelope('Cheer', 0.52),
    shy = envelope('Shy', 0.78),
    wow = name === 'Wow' ? smooth(t, 0.12, 0.43) * smooth(edge, 0.03, 0.55) : 0,
    nap = envelope('Nap', 1.07),
    stretch = envelope('Stretch', 1.28),
    sulk = envelope('Pout', 0.51);
  const peek = shy * Math.sin(phase * 2),
    gasp = wow * (1 - smooth(t, 0.51, 0.96)),
    snooze = nap * Math.cos(phase * 2),
    puff = sulk * (0.79 + 0.21 * Math.cos(phase * 4)),
    shake = sulk * Math.sin(phase * 4);
  const jump = name === 'Cheer' ? Math.max(0, 1 - ((edge - 0.68) / 0.29) ** 2) : 0;
  const crouch = name === 'Cheer' ? 1 - smooth(Math.abs(edge - 0.29), 0, 0.16) : 0;
  const raise = 0.21 * jump + 0.067 * gasp;
  expression(rig, index, name, t, { close, wave, sip, cheer, shy, wow, nap, stretch, sulk, puff });
  const dance = name === 'Dance',
    walk = name === 'Walk';
  const side = index ? 1 : -1;
  const sway = dance ? Math.sin(phase * 2) : 0;
  const step = walk ? Math.sin(phase) : 0;
  const bounce = dance ? 0.114 * Math.pow(sway, 2) : walk ? 0.052 * step * step : 0;
  const breathe = name === 'Idle' ? Math.sin(2 * phase) : 0;
  const glance = name === 'Idle' ? Math.sin(phase) * 0.14 : 0;
  const hop = name === 'Wave' ? Math.max(0, 1 - ((t - 0.46) / 0.208) ** 2) * 0.135 : 0;
  const anticipation = name === 'Wave' ? Math.exp(-(((t - 0.21) / 0.087) ** 2)) * 0.05 : 0;
  const drift = dance ? 0.102 * sway : walk ? 0.035 * Math.cos(phase) : 0;
  p.position.set(
    drift + 0.048 * peek + 0.02 * shake,
    bounce +
      hop -
      anticipation +
      0.009 * breathe +
      raise -
      0.061 * crouch +
      0.075 * stretch -
      0.048 * nap +
      0.015 * snooze +
      0.018 * puff,
    -0.035 * wow,
  );
  p.rotation.set(
    0.025 * step - 0.06 * wow + 0.07 * nap - 0.065 * stretch,
    0.03 * step + 0.175 * sway + 0.13 * peek + 0.075 * shake,
    -drift * 0.77 + 0.034 * side * wave + 0.061 * side * jump - 0.085 * peek + 0.052 * side * nap,
  );
  head.position.set(
    0,
    1.337 +
      0.014 * breathe +
      0.019 * Math.sin(phase * 4) * Number(dance) -
      0.052 * nap -
      0.041 * shy +
      0.026 * gasp +
      0.019 * stretch,
    0.013 * sip + 0.059 * nap + 0.029 * puff,
  );
  head.rotation.set(
    -0.232 +
      0.019 * breathe +
      0.15 * close +
      0.16 * reach -
      0.08 * sip +
      0.072 * wave * Math.cos(phase * 2) +
      0.055 * Math.sin(4 * phase) * Number(dance) +
      0.14 * shy -
      0.084 * gasp +
      0.28 * nap +
      0.056 * snooze -
      0.138 * stretch -
      0.068 * jump +
      0.071 * puff,
    glance -
      side * 0.1 * wave +
      side * 0.22 * close -
      0.085 * sway +
      0.042 * peek +
      0.09 * shake +
      side * 0.115 * sulk,
    side * (0.043 * Math.sin(phase) * Number(name === 'Idle') + 0.135 * wave + 0.078 * close) -
      0.117 * sway -
      0.033 * step +
      side * (0.092 * shy + 0.237 * nap + 0.083 * jump) +
      0.072 * stretch * Math.sin(phase * 2) -
      0.08 * shake,
  );
  prop.rotation.z =
    (index ? 0 : 0.152) +
    0.06 * sway -
    0.038 * step +
    0.067 * wave * Math.sin(phase * 3) +
    0.086 * cheer * Math.sin(phase * 3) -
    0.1 * shake +
    0.061 * peek;
  for (let j = 0; j < 2; j++) {
    const s = j ? 1 : -1;
    ears[j].rotation.z =
      s *
      (0.023 * breathe +
        0.12 * wave * Math.sin(phase * 4) +
        0.095 * sway -
        0.071 * step +
        0.22 * shy +
        0.19 * nap -
        0.24 * gasp +
        0.16 * jump +
        0.21 * puff);
    const greeting = j === index ? wave * (1.8 + 0.41 * Math.sin(phase * 4)) : 0;
    const arm = arms[j];
    arm.rotation.order = 'YXZ';
    arm.position.set(
      s * (0.379 - reach * 0.139 + 0.054 * close - 0.044 * shy - 0.039 * nap + 0.055 * stretch),
      0.723 +
        0.135 * reach +
        (0.035 + side * 0.078) * close +
        0.109 * shy -
        0.067 * nap +
        0.068 * stretch +
        0.021 * jump,
      0.228 * close +
        0.181 * reach +
        0.057 * wave +
        0.251 * shy +
        0.221 * nap +
        0.081 * wow +
        0.082 * sulk,
    );
    arm.scale.y = 1 + 0.368 * close + 0.32 * shy + 0.19 * stretch + 0.13 * cheer;
    arm.rotation.set(
      -1.49 * close -
        (1.28 + 0.286 * sip) * reach -
        s * step * 0.51 -
        0.19 * wave -
        0.2 * Number(dance) -
        2.12 * shy -
        1.27 * nap -
        0.36 * wow -
        0.41 * sulk +
        0.048 * shake,
      -s * (0.41 * reach + 0.21 * close + 0.52 * nap),
      s *
        (-0.214 * close -
          0.24 * reach +
          greeting +
          (dance ? 0.99 + s * sway * 0.62 : 0) +
          0.044 * breathe +
          1.41 * cheer +
          0.48 * jump -
          0.36 * shy +
          0.067 * s * peek +
          0.88 * wow +
          0.33 * gasp -
          0.58 * nap +
          2.03 * stretch +
          0.32 * puff),
      'YXZ',
    );
    const lift = Math.max(0, s * step),
      kick = Math.max(0, s * sway);
    const stomp = sulk * Math.max(0, s * Math.sin(phase * 2));
    feet[j].position.set(
      s * (0.244 + 0.058 * jump - 0.044 * shy) + 0.042 * sway,
      0.179 + hop + lift * 0.127 + 0.131 * kick + raise + 0.094 * stomp + 0.018 * stretch,
      0.093 +
        (walk ? -s * 0.104 * Math.cos(phase) : 0) +
        0.144 * kick +
        0.083 * nap +
        0.037 * stomp +
        0.044 * s * jump,
    );
    feet[j].rotation.x =
      -s * 0.235 * step - 0.265 * kick + 0.21 * jump - 0.089 * stomp + 0.31 * stretch;
  }
}
export function createToy(index) {
  const rig = bear(index),
    { p, head, arms, eyes, feet, prop, ears, expression: face } = rig;
  const groups = [
    [p, 'position', 'quaternion'],
    [head, 'position', 'quaternion'],
    [prop, 'quaternion'],
    ...arms.map((v) => [v, 'position', 'quaternion', 'scale']),
    ...eyes.map((v) => [v, 'scale']),
    ...face.eyebrows.map((v) => [v, 'scale', 'position', 'quaternion']),
    ...[
      ...face.happy,
      ...face.closed,
      ...face.cheeks,
      face.smile,
      face.open,
      face.pout,
      face.tongue,
    ].map((v) => [v, 'scale']),
    ...feet.map((v) => [v, 'position', 'quaternion']),
    ...ears.map((v) => [v, 'quaternion']),
  ];
  const joints = groups.flatMap(([node, ...props]) =>
    props.map((key) => ({ node, key, rest: node[key].clone() })),
  );
  const clips = Object.entries(lengths).map(([name, duration]) => {
    const times = [],
      values = joints.map(() => []),
      n = Math.round(duration * 30);
    for (let frame = 0; frame <= n; frame++) {
      const t = (duration * frame) / n;
      times.push(t);
      pose(rig, index, name, t);
      joints.forEach(({ node, key }, i) => node[key].toArray(values[i], values[i].length));
    }
    const tracks = joints.map(({ node, key }, i) => {
      const Track = key === 'quaternion' ? QuaternionKeyframeTrack : VectorKeyframeTrack;
      return new Track(node.name + '.' + key, times, values[i]).optimize();
    });
    return new AnimationClip(name, duration, tracks);
  });
  for (const { node, key, rest } of joints) node[key].copy(rest);
  return { model: rig.model, clips };
}
