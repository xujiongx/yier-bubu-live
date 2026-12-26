import { decorActions } from './decor-actions.js';
import { windowActions } from './window-actions.js';
import { livingRoom } from './living-room.js';
import { teaTable } from './tea-table.js';

// Canvas taps and the accessible object browser use the same actions and clock.
export function roomActions(home, controls) {
  const actions = new Map();
  const objects = new Map();
  function bind(object, id, label, run) {
    if (!object || objects.has(object) || actions.has(id))
      throw new Error('Invalid interaction: ' + id);
    const entry = { id, label, run, object };
    actions.set(id, entry);
    objects.set(object, entry);
  }
  const updates = [livingRoom, teaTable, windowActions, decorActions].map((setup) =>
    setup(home, { ...controls, bind })
  );
  function pick(intersections) {
    for (const hit of intersections) {
      if (hit.object.material?.depthWrite === false) continue;
      // A cup, book, curtain, or cushion takes priority over its parent furniture.
      // A hidden ancestor still invalidates the whole hit, even after finding a child.
      let node = hit.object,
        action;
      while (node && node.visible) {
        action ??= objects.get(node);
        node = node.parent;
      }
      if (!node && action) return { action, hit };
    }
  }
  return {
    actions,
    pick,
    tick(time) {
      for (const update of updates) update(time);
    },
  };
}
