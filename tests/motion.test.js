import assert from 'node:assert/strict';
import { Matrix3, Triangle, Vector3 } from 'three';
import { createPureResidents } from '../src/characters/code-actors.js';
import { armRadius } from '../src/characters/paws.js';
import { friends } from '../src/interactions/friends.js';
import { buildRoom } from '../src/scene/room.js';
import { group } from '../src/scene/shapes.js';

// 按钮事件和动画帧共用可控时钟，仅模拟页面控件和阴影画布。
let ms = 0;
const reduced = process.env.REDUCED === '1';
globalThis.performance = { now: () => ms };
globalThis.matchMedia = () => ({ matches: reduced });
const view = { dataset: {}, setAttribute() {}, querySelector: () => ({}) };
globalThis.document = {
  getElementById: () => view,
  createElement: () => ({
    getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }),
  }),
};
const home = buildRoom(group());
const { room, table, cups } = home;
const actors = createPureResidents();
let speech = null;
let spoken = 0;
const sound = {
  speechAt: () => speech,
  perform() {
    spoken++;
  },
  setDancing() {},
  stop() {
    speech = null;
  },
};
const pair = friends(home, () => {}, actors, sound);
pair.tick(0, 0.303);
room.updateMatrixWorld();
const tableOrigin = table.position.clone();
const cupSizes = cups.map((c) => c.getWorldScale(new Vector3()));
const faces = pair.spots.map((spot) => spot.getObjectByName('脸颊与额头'));
for (const face of faces) face.geometry.computeBoundingBox();
const overlaps = new Map();
const outfits = ['草莓背带裙', '星星背带裤'].map((name, i) => actors[i].body.getObjectByName(name));
for (const outfit of outfits) {
  assert.ok(outfit?.isMesh && outfit.visible, 'Missing outfit');
  assert.equal(
    outfit.geometry.groups.reduce((total, group) => total + group.count, 0),
    outfit.geometry.index.count,
  );
}

function checkGap(part, gap, tolerance) {
  const key = `${view.dataset.left}/${view.dataset.right} ${part}`;
  assert.ok(Number.isFinite(gap), `Invalid ${key} at ${ms} ms`);
  if (gap < (overlaps.get(key)?.gap ?? -tolerance)) overlaps.set(key, { ms, gap });
}

// 从肩到掌心沿弧线取样，半径与 paws.js 的截面一致。用世界坐标比较不同角色。
function sampleArm({ shoulder, palm, bend }, transform) {
  return [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const center = shoulder
      .clone()
      .lerp(palm, t)
      .addScaledVector(bend, 4 * t * (1 - t));
    return { point: center.applyMatrix4(transform), radius: armRadius(t) };
  });
}

function checkArms() {
  const arms = actors.flatMap((b) => b.arms.map((arm) => sampleArm(arm, b.shoulders.matrixWorld)));
  let gap = Infinity;
  for (let i = 0; i < arms.length; i++) {
    for (let j = i + 1; j < arms.length; j++) {
      for (const a of arms[i]) {
        for (const b of arms[j])
          gap = Math.min(gap, a.point.distanceTo(b.point) - a.radius - b.radius);
      }
    }
  }
  checkGap('arms', gap, 0.01);
}

// 在两张脸的中心连线上投影实际脸颊网格。每帧只转换一次投影轴，保留旋转和缩放。
function furthest(face, axis) {
  const local = axis
    .clone()
    .applyMatrix3(new Matrix3().setFromMatrix4(face.matrixWorld).transpose());
  const vertices = face.geometry.attributes.position;
  const point = new Vector3();
  let extent = -Infinity;
  for (let i = 0; i < vertices.count; i++)
    extent = Math.max(extent, point.fromBufferAttribute(vertices, i).dot(local));
  return extent + point.setFromMatrixPosition(face.matrixWorld).dot(axis);
}

function advance(duration, left = 'Idle', right = left) {
  const end = ms + duration;
  while (ms < end) {
    ms = Math.min(ms + 50, end);
    pair.tick(ms / 1000, 0.303);
    room.updateMatrixWorld();
    let visibleFaces = 0;
    room.traverseVisible((node) => {
      if (faces.includes(node)) visibleFaces++;
      assert.ok(
        node.matrixWorld.elements.every(Number.isFinite),
        `Invalid ${node.name} at ${ms} ms`,
      );
    });
    assert.equal(visibleFaces, 2, `Missing actor at ${ms} ms`);
    const [a, b] = faces.map((face) =>
      face.geometry.boundingBox.getCenter(new Vector3()).applyMatrix4(face.matrixWorld),
    );
    const axis = b.sub(a).normalize();
    const leftEdge = furthest(faces[0], axis);
    const rightEdge = -furthest(faces[1], axis.negate());
    checkGap('heads', rightEdge - leftEdge, 0.02);
    checkArms();
    for (const [i, c] of cups.entries()) {
      const scale = c.getWorldScale(new Vector3()).divide(cupSizes[i]);
      assert.ok(
        c.visible && Math.min(scale.x, scale.y, scale.z) >= 0.999,
        `Cup shrank at ${ms} ms`,
      );
    }
  }
  assert.deepEqual([view.dataset.left, view.dataset.right], [left, right]);
}

advance(1000);
const furniture = [table, home.legs, ...home.saucers, ...cups];
const atRest = furniture.map((item) => item.matrixWorld.clone());
function checkTable() {
  for (const [i, item] of furniture.entries()) {
    assert.ok(
      item.matrixWorld.elements.every((v, k) => Math.abs(v - atRest[i].elements[k]) < 1e-5),
      `Table or tea service did not return at ${ms} ms`,
    );
  }
}

// 正常模式下第一帧仍应在放杯，不能直接闪回原位。减少动态效果时允许立即归位。
function interruptTea(next, left, right = left) {
  const firstFrame = 16;
  const held = cups.map((cup) => cup.getWorldPosition(new Vector3()));
  for (const [i, saucer] of home.saucers.entries()) {
    assert.ok(
      held[i].distanceTo(saucer.getWorldPosition(new Vector3())) > 0.25,
      'Cup never lifted',
    );
  }
  next();
  if (reduced) {
    advance(firstFrame, left, right);
  } else {
    advance(firstFrame, 'Tea');
    for (const [i, cup] of cups.entries()) {
      const distance = held[i].distanceTo(cup.getWorldPosition(new Vector3()));
      assert.ok(distance < 0.25, `Cup ${i} jumped ${distance} on the first frame`);
    }
    advance(550 - firstFrame, left, right);
  }
  checkTable();
}

pair.greet(0);
advance(600, 'Wave', 'Idle');
advance(1300);

// 抱紧时把掌心放回对方衣服的局部空间，测量它到衣服表面的距离。
function palmGap(palm, outfit) {
  const { index, attributes } = outfit.geometry;
  const center = outfit.worldToLocal(palm.clone());
  const triangle = new Triangle(),
    nearest = new Vector3();
  let distance = Infinity;
  for (let j = 0; j < index.count; j += 3) {
    triangle.setFromAttributeAndIndices(
      attributes.position,
      index.getX(j),
      index.getX(j + 1),
      index.getX(j + 2),
    );
    triangle.closestPointToPoint(center, nearest);
    distance = Math.min(distance, nearest.distanceTo(center));
  }
  return distance - armRadius(1);
}

function checkChin(actor, maxOffset) {
  const chin = actor.root.worldToLocal(actor.head.getWorldPosition(new Vector3()));
  assert.ok(chin.y > 1.02 && chin.y < 1.11, `Chin height ${chin.y} at ${ms} ms`);
  assert.ok(Math.hypot(chin.x, chin.z) < maxOffset, `Chin off collar at ${ms} ms`);
}

for (const actor of actors) checkChin(actor, 0.06);
pair.hug();
for (const delta of [1150, 450, 700]) {
  advance(delta, 'Hug');
  const [front, back] = pair.spots;
  assert.ok(front.position.z - back.position.z > 0.9, 'Hug lacks depth');
  for (const [i, actor] of actors.entries()) {
    checkChin(actor, 0.33);
    const here = pair.spots[i].position,
      there = pair.spots[1 - i].position;
    const facing = actor.head.getWorldDirection(new Vector3());
    assert.ok(facing.dot(there.clone().sub(here).normalize()) > 0.4, 'Head turned away from hug');
    assert.ok(
      actor.eyes.every((eye) => eye.closed.visible),
      'Eyes open during hug',
    );
    assert.ok(actor.arms[1].palm.y - actor.arms[0].palm.y > 0.34, 'Both arms at same height');
    for (const { palm } of actor.arms) {
      const point = actor.shoulders.localToWorld(palm.clone());
      assert.ok(point.distanceTo(there) < point.distanceTo(here), 'Hug did not cross the midpoint');
      const gap = palmGap(point, outfits[1 - i]);
      assert.ok(gap >= -0.005 && gap < 0.035, `Paw to outfit gap ${gap} at ${ms} ms`);
    }
  }
}
advance(1500);
for (const actor of actors) {
  checkChin(actor, 0.06);
  assert.equal(actor.neck.scale.z, 1);
}
pair.walk();
advance(2600, 'Walk');
advance(2800);

pair.tea();
advance(2250, 'Tea');
assert.ok(
  home.legs.scale.y < 1 && table.position.distanceTo(tableOrigin) > 1,
  'Table did not move',
);
for (const [i, c] of cups.entries()) {
  const { sip, shoulders, arms } = actors[i];
  // 将嘴唇变换至茶杯坐标，测量它到杯沿圆周的距离。
  const lip = c.worldToLocal(sip.children[0].getWorldPosition(new Vector3()));
  const rimGap = Math.hypot(lip.y - 0.246, Math.hypot(lip.x, lip.z) - 0.153);
  assert.ok(sip.visible && rimGap < 0.055, `Cup ${i} lip gap ${rimGap}`);
  const grip = shoulders.worldToLocal(c.localToWorld(new Vector3(0, 0.123, 0)));
  for (const { side, palm } of arms) {
    const offset = palm.clone().sub(grip);
    assert.ok(offset.distanceTo(new Vector3(side * 0.336, 0, 0)) < 0.02, `Missed cup ${i}`);
  }
}
advance(2500);
checkTable();

// 拥抱中途切换喝茶，喝到后半程再切换成布布单人表情。
pair.hug();
advance(1800, 'Hug');
pair.tea();
advance(16, reduced ? 'Tea' : 'Hug');
advance(2800, 'Tea');
interruptTea(() => pair.emote('Wow', '1', false), 'Idle', 'Wow');
assert.ok(!actors[0].roundMouth.visible && actors[1].roundMouth.visible);
advance(3000);

// 喝茶前半程切到跳舞，再从跳舞直接切到表情。
pair.tea();
advance(1800, 'Tea');
interruptTea(pair.dance, 'Dance');
advance(2450, 'Dance');
for (const tag of ['Cheer', 'Shy', 'Wow', 'Nap', 'Stretch', 'Pout']) {
  assert.ok(pair.emote(tag, 'both', false));
  advance(500, tag);
  for (const b of actors) {
    assert.equal(b.frown.visible, tag === 'Pout');
    if (tag === 'Wow') assert.ok(b.roundMouth.visible && b.eyes.every((eye) => eye.wide.visible));
    if (tag === 'Pout') assert.ok(!b.smile.visible && !b.mouth.visible && !b.roundMouth.visible);
  }
  advance(4600);
}

assert.ok(pair.emote('Shy', '0', true));
advance(5500, 'Shy', 'Idle');
assert.ok(pair.emote('Wow', '1', true));
advance(600, 'Shy', 'Wow');
pair.stopEmotes();
advance(500);

// 走完整动画帧，检查每只熊始终只有一个口型，音量和台词进度都能改变嘴形。
function checkMouths(left, right) {
  const shapes = ['mouth', 'smile', 'sip', 'roundMouth', 'frown', 'pout'];
  const visible = actors.map((b) => shapes.filter((shape) => b[shape].visible));
  assert.deepEqual(visible, [[left], [right]], `Unexpected mouths at ${ms} ms`);
}
const restingMouths = actors.map((b) => b.mouth.matrix.clone());
speech = { index: 0, open: 0.9, time: 0.12 };
advance(16);
checkMouths('mouth', 'smile');
const wideHeight = actors[0].mouth.scale.y;
speech = { index: 0, open: 0.4, time: 0.12 };
advance(16);
checkMouths('pout', 'smile');
speech = { index: 0, open: 0.4, time: 0.3 };
advance(16);
checkMouths('mouth', 'smile');
assert.ok(actors[0].mouth.scale.y < wideHeight);
speech = { index: 1, open: 0.8, time: 0.1 };
advance(16);
checkMouths('smile', 'mouth');
assert.deepEqual(actors[0].mouth.matrix, restingMouths[0]);
speech = { index: 1, open: 0.04, time: 0.4 };
advance(16);
checkMouths('smile', 'smile');
speech = null;
advance(16);
checkMouths('smile', 'smile');
assert.deepEqual(actors[1].mouth.matrix, restingMouths[1]);

// 说话时保留生气的眉毛，停顿时恢复表情，喝茶时杯沿处始终保留抿嘴。
assert.ok(pair.emote('Pout', '1', false));
speech = { index: 1, open: 0.9, time: 0.5 };
advance(500, 'Idle', 'Pout');
checkMouths('smile', 'mouth');
assert.ok(actors[1].brows.visible);
speech = null;
advance(16, 'Idle', 'Pout');
checkMouths('smile', 'frown');
assert.ok(actors[1].brows.visible);
pair.stopEmotes();
advance(500);
assert.ok(!actors[1].brows.visible);
pair.tea();
speech = { index: 0, open: 0.9, time: 0.2 };
advance(2250, 'Tea');
checkMouths('sip', 'sip');
speech = null;
advance(2500);
checkTable();

// 单独点击茶杯时，只有对应的角色拿杯，另一杯始终随托盘移动。
for (const i of [0, 1]) {
  pair.tea(i);
  const tags = i ? ['Idle', 'Tea'] : ['Tea', 'Idle'];
  advance(2250, ...tags);
  assert.ok(actors[i].sip.visible && !actors[1 - i].sip.visible);
  assert.ok(!pair.canSnack(i));
  const saucer = home.saucers[1 - i].getWorldPosition(new Vector3());
  assert.ok(cups[1 - i].getWorldPosition(new Vector3()).distanceTo(saucer) < 0.002);
  pair.react('jump');
  advance(150, ...tags);
  assert.ok(!view.dataset.leftReaction && !view.dataset.rightReaction);
  pair.rest();
  advance(16, ...(reduced ? ['Sofa', 'Sofa'] : tags));
  advance(2600, 'Sofa');
  checkTable();
  assert.equal(pair.sofaProgress, 1);
  assert.ok(pair.canSnack());
  for (const spot of pair.spots) {
    const at = home.sofa.worldToLocal(spot.position.clone());
    assert.ok(Math.abs(at.y - 0.91) < 0.01 && Math.abs(at.x) < 1.56 && at.z < 0.76);
  }
  if (i) pair.rest();
  advance(i ? 1700 : 6100);
  assert.equal(pair.sofaProgress, 0);
}

// 吃饼干跟随嘴唇，其余反应不会触发新的台词，也不会打断循环动作。
pair.react('taste', [0]);
advance(240);
checkMouths('mouth', 'smile');
const lip = actors[0].sip.children[0].getWorldPosition(new Vector3());
assert.ok(pair.mouthAt(0).distanceTo(lip) < 0.05);
advance(300);
assert.ok(actors[0].eyes.every((eye) => eye.closed.visible));
pair.emote('Shy', '1', true);
const beforeReactions = spoken;
for (const type of ['jump', 'happy', 'look', 'surprise', 'sleepy']) {
  pair.react(type);
  advance(600, 'Idle', 'Shy');
  assert.equal(view.dataset.leftReaction, type);
  assert.ok(!view.dataset.rightReaction);
}
pair.stopEmotes();
advance(2300);
assert.ok(!view.dataset.leftReaction);
assert.equal(spoken, beforeReactions);

const issues = [...overlaps].map(
  ([key, frame]) => `${key} at ${frame.ms} ms, gap ${frame.gap.toFixed(4)}`,
);
assert.equal(issues.length, 0, issues.join('\n'));
console.log('Motion checks passed');
