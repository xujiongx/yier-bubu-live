import { durations } from '../characters/code-actors.js';

// 12bb's broadcast studio leaves this much silence between speakers.
export const dialogueGap = 0.3;

// Times are in seconds from the start of the pose, after any return motion.
// The cup leaves its saucer at 0.91, tilts at 1.79 and lands at 3.59.
const actions = {
  Hug: {
    lines: [
      [0, 'yier-hug'],
      [1.28, 'bubu-hug'],
    ],
    effects: [
      [0.83, 'hug'],
      [1.14, 'heart'],
      [2.11, 'heart'],
    ],
  },
  Tea: {
    lines: [
      [0, 'bubu-tea'],
      [2.71, 'yier-tea'],
    ],
    effects: [
      [0.91, 'clink'],
      [1.99, 'sip'],
      [3.59, 'clink'],
    ],
  },
  Dance: { lines: [[0, 'yier-dance']] },
  Rest: { lines: [[0, 'bubu-rest']] },
  Sofa: {
    lines: [[0, 'bubu-rest']],
    effects: [
      [0.19, 'step'],
      [0.46, 'step'],
      [0.73, 'step'],
      [1, 'step'],
      [1.8, 'hug'],
    ],
  },
  Walk: {
    lines: [
      [0, 'bubu-walk'],
      [durations.Walk - 0.35, 'yier-home'],
    ],
    effects: Array.from({ length: 10 }, (_, i) => [((i + 0.5) * durations.Walk) / 10, 'step']),
  },
  Home: { lines: [[0, 'yier-home']] },
  // The plant and lighting can change independently of the residents' pose.
  Water: {
    scope: 'plant',
    lines: [[0.67, 'yier-water']],
    effects: [
      [0, 'water'],
      [0.9, 'twinkle'],
    ],
  },
  Night: { scope: 'light', lines: [[0.2, 'bubu-night']], effects: [[0, 'twinkle']] },
  Day: { scope: 'light', lines: [[0.2, 'yier-day']], effects: [[0, 'twinkle']] },
};
const gestures = {
  Wave: [],
  Cheer: [0.5, 1.5, 2.5].map((n) => [(n * durations.Cheer) / 3, 'clap']),
  Shy: [[0.22, 'twinkle']],
  Wow: [[0.03, 'surprise']],
  Nap: [[2.66, 'yawn']],
  Stretch: [[0.52, 'yawn']],
  Pout: [[0.18, 'step']],
};

export function cuesFor(tag, actors) {
  if (tag === 'Tea' && actors?.length === 1) {
    const { lines, effects } = actions.Tea;
    return { effects, lines: [lines[1 - actors[0]]] };
  }
  if (actions[tag]) return actions[tag];
  // When both residents are selected, the second waits for the first line
  // to finish. Looping a pose should never repeat a line indefinitely.
  return {
    lines: actors.map((i) => [0.08, (i ? 'bubu-' : 'yier-') + tag.toLowerCase()]),
    effects: gestures[tag],
  };
}
