import { Toy, pose } from './pure-motion.js';

const durations = [4.8, 1.8, 1.8, 2.4, 2.4, 2.4, 4.8, 3.6, 4.8, 2.4, 2.4, 0.8, 3.4, 3, 2.8, 2.4, 2.4, 2.4];
const moveIds = {
  Idle: 0,
  Wave: 1,
  Walk: 11,
  Dance: 3,
  Hug: 7,
  Tea: 8,
  Cheer: 9,
  Shy: 13,
  Wow: 5,
  Nap: 6,
  Stretch: 12,
  Pout: 14,
};

export function createPureActor(index) {
  const rig = Toy.makeBear(index);
  const model = rig.root;
  model.name = index ? '布布' : '一二';
  model.userData.actor = index;
  model.userData.codeCharacter = true;
  rig.shade = { material: { opacity: 0.493 } };
  rig.feetShadow = [-1, 1].map(() => ({ material: { opacity: 0.73 }, position: { x: 0 } }));
  let previous = -1;
  model.performer = {
    duration(tag) {
      const id = moveIds[tag];
      return id === undefined ? 0 : durations[id];
    },
    update(tag, local, idle, now, reduced) {
      const id = moveIds[tag] ?? 0;
      const duration = durations[id] || durations[0];
      const time = (tag === 'Idle' ? idle : local) % duration;
      const phase = time / duration;
      const delta = previous < 0 ? 1 / 60 : Math.min(0.12, Math.max(0, now - previous));
      pose(rig, id, time, phase, delta, 0, reduced, false);
      previous = now;
      return true;
    },
    dispose() {},
  };
  pose(rig, 0, 0, 0, 1 / 60, 0, true, true);
  return model;
}

export function createPureResidents() {
  return [createPureActor(0), createPureActor(1)];
}
