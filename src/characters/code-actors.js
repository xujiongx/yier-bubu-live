import { makeBear } from './pure-bears.js';

export const durations = {
  Wave: 1.8,
  Walk: 5.2,
  Dance: 2.4,
  Hug: 3.6,
  Tea: 4.5,
  Sofa: 8,
  Cheer: 2.4,
  Shy: 3,
  Wow: 2.4,
  Nap: 4.8,
  Stretch: 3.4,
  Pout: 2.8,
};

export function createPureResidents() {
  return [makeBear(0), makeBear(1)];
}
