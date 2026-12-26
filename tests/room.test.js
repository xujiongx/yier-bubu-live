import assert from 'node:assert/strict';
import { Group, Raycaster, Vector3 } from 'three';
import { buildRoom } from '../src/scene/room.js';
import { createPureResidents } from '../src/characters/code-actors.js';
import { friends } from '../src/interactions/friends.js';
import { roomActions } from '../src/interactions/room-actions.js';
import { areas } from '../src/interactions/explore.js';

let time = 0,
  night = false,
  light = true;
const reduced = process.env.REDUCED === '1';
globalThis.performance = { now: () => time * 1000 };
globalThis.matchMedia = () => ({ matches: reduced });
const view = { dataset: {}, setAttribute() {}, querySelector: () => ({}) };
globalThis.document = {
  getElementById: () => view,
  createElement: () => ({
    getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }),
  }),
};
const home = buildRoom(new Group());
const { room, biscuits, doors, books } = home;
const bears = friends(home, () => {}, createPureResidents());
const effects = [];
const { pick, actions, tick } = roomActions(home, {
  bears,
  reduced,
  say() {},
  effect: (name) => effects.push(name),
  isNight: () => night,
  setTime() {
    night = !night;
    home.lighting(night, light);
  },
  toggleLight() {
    light = !light;
    home.lighting(night, light);
  },
});
function advance(seconds) {
  time += seconds;
  bears.tick(time, 0.32);
  tick(time);
  room.updateMatrixWorld();
  room.traverseVisible((node) =>
    assert.ok(node.matrixWorld.elements.every(Number.isFinite), node.name)
  );
}
const triggered = new Set();
function use(id, after = 0) {
  triggered.add(id);
  actions.get(id).run(time);
  advance(after);
}
const items = areas.flatMap((area) => area.items);
assert.equal(items.length, new Set(items).size);
assert.deepEqual(new Set([...items, 'yier', 'bubu']), new Set(actions.keys()));
home.lighting(false, true);
advance(0);
// Walk all visible solid meshes, not just the known roots in the action registry.
// A clickable parent must not mask an independent object nested inside it.
room.traverseVisible((object) => {
  if (object.isMesh && object.material.depthWrite) assert.ok(pick([{ object }]), object.uuid);
});
const ray = new Raycaster();
function hit(node, az = 0.32, el = 0.29) {
  const eye = new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const point = node.getWorldPosition(new Vector3()).addScaledVector(eye, 10);
  ray.set(point, eye.negate());
  return pick(ray.intersectObject(room, true))?.action.id;
}
assert.equal(hit(home.cookie.children[0]), 'cookie');
assert.equal(hit(home.cups[0].children[0]), 'white-cup');
assert.equal(hit(home.cups[1].children[0]), 'red-cup');
assert.equal(hit(home.print.peach), 'peach-print');
assert.equal(hit(home.lamps[4].bulb), 'lights');
assert.equal(hit(home.folds[0].top, 1.12), 'curtains');
assert.equal(hit(home.seed.children[0]), 'seed');
assert.equal(pick([{ object: home.sofa.children[0] }]), undefined, 'A shadow captured the click');
bears.setVisible(false);
home.plant.visible = false;
advance(0);
assert.equal(hit(home.pillows[0]), 'berry');
assert.equal(hit(home.pillows[1]), 'peach');
for (const [i, book] of books.entries()) {
  assert.equal(hit(book.spine, 0.085, 0.28), 'book-' + (i + 1));
}
assert.ok(!pick([{ object: bears.spots[0] }]), 'Hidden hierarchy captured the click');
bears.setVisible(true);
home.plant.visible = true;
use('sofa', 2.5);
assert.ok(home.arms[0].scale.y < 1 && home.pillows[1].scale.z < 0.4);
use('sofa', 2);
assert.equal(home.pillows[1].scale.z, 1);
// Tapping both cushions on an occupied sofa should wake the residents just once.
use('sofa', 2.5);
use('berry');
use('peach');
assert.equal(bears.resting, false);
if (!reduced) advance(1.6);
advance(0.48);
assert.equal(bears.sofaProgress, 0);
assert.ok(home.pillows.every((p) => (reduced ? p.scale.y < 1 : p.position.y > 2)));
advance(1.1);
for (const id of ['berry', 'peach']) {
  const item = actions.get(id).object,
    initial = item.position.clone();
  use(id, 0.48);
  assert.ok(reduced ? item.scale.y < 1 : item.position.y > initial.y + 1);
  advance(1.1);
  assert.ok(item.position.equals(initial));
}
for (const [name, material, n] of [
  ['wallpaper', home.wallColors[0], 3],
  ['trim', home.trim.children[0].material, 3],
  ['rug', home.weave.material, 4],
]) {
  const initial = material.color.clone();
  use(name, 0.6);
  assert.ok(!material.color.equals(initial));
  for (let i = 1; i < n; i++) use(name, 0.6);
  assert.ok(material.color.equals(initial));
}
use('floor', 0.87);
assert.ok(home.floor.children.at(-1).visible);
use('plant', 1.4);
assert.ok(home.leaves.children.at(-1).visible);
use('cookie', 0.1);
use('table', 0.1);
assert.ok(
  biscuits.every((b) => b.visible),
  'Interrupted bite should be returned'
);
advance(5);
for (const [i, id] of ['white-cup', 'red-cup'].entries()) {
  use(id, 2.2);
  assert.equal(bears.spots[i].name, 'Tea');
  assert.equal(bears.spots[1 - i].name, 'Idle');
  advance(2.5);
  use(i ? 'red-saucer' : 'white-saucer', 0.7);
  assert.ok(home.cups[i].children.at(-1).visible);
}
for (let i = 0; i < 3; i++) {
  use('cookie', 0.42);
  advance(0.43);
  assert.equal(biscuits.filter((b) => b.visible).length, 2 - i);
  assert.equal(effects.at(-1), 'crunch');
  advance(1);
}
use('cookie', 0.5);
assert.ok(biscuits.every((b) => b.visible && b.scale.x === 1));
use('window');
use('curtains', 0.32);
use('curtains', 0.12);
use('curtains', 1);
assert.ok(night && home.folds[0].top.scale.x > 1.9);
use('lights', 1.4);
assert.ok(home.lamps.every((l) => l.bulb.material.emissiveIntensity === 0));
use('clock', 0.3);
assert.ok(home.clockChimes.visible);
use('seed', 1.3);
assert.ok(home.sprout.visible);
use('frame');
use('berry-print');
use('peach-print');
use('heart-print', 0.35);
assert.ok(home.print.berry.scale.z > 1 && home.print.peach.scale.z > 1);
assert.ok(home.print.love.children[0].material.emissiveIntensity > 0);
use('door-left', 1.3);
assert.ok(doors[0].spring.visible && !doors[1].spring.visible);
use('door-right', 1.3);
assert.ok(doors.every((d) => d.spring.visible));
use('cabinet', 1.3);
assert.ok(doors.every((d) => !d.spring.visible));
use('chick');
use('gift', 1.32);
assert.ok(doors.every((d) => d.spring.visible));
use('lamp');
assert.ok(!light && home.lampShade.emissiveIntensity === 0);
use('radio', 0.3);
assert.equal(bears.spots[0].name, 'Dance');
use('radio');
use('shelf', 0.5);
assert.ok(home.windChimes.visible);
use('chimes');
use('orange');
use('art', 1.5);
assert.ok(home.moonrise.visible);
use('vase');
for (let i = 0; i < 3; i++) {
  use('flower-' + (i + 1), 0.3);
  assert.ok(home.stems[i].bloom.scale.x > 0.123);
}
const positions = books.map((b) => b.root.position.clone());
for (const [i, book] of books.entries()) {
  use('book-' + (i + 1), 1.1);
  assert.ok(book.halves[0].rotation.y > 1 && home.bookStand.position.z > 0.6);
  advance(3);
  assert.ok(books.every((b, j) => b.root.position.distanceTo(positions[j]) < 1e-6));
}
for (let i = 0; i < 27; i++) use('book-' + (1 + (i % 12)), 0.14);
advance(6);
assert.ok(books.every((b, j) => b.root.position.distanceTo(positions[j]) < 1e-6));
assert.deepEqual(triggered, new Set(items));
console.log('Room checks passed (' + items.length + ' object interactions)');
