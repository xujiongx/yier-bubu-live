import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { AnimationClip, AnimationMixer, Box3, Group, PropertyBinding, VectorKeyframeTrack } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { playback } from './playback.js';

const expected = [
  'Idle',
  'Wave',
  'Dance',
  'Hug',
  'Tea',
  'Walk',
  'Cheer',
  'Shy',
  'Wow',
  'Nap',
  'Stretch',
  'Pout',
];
const propertySizes = { position: 3, quaternion: 4, scale: 3 };

function validateClip(scene, clip, label) {
  assert.ok(Number.isFinite(clip.duration) && clip.duration > 0, label + ' 时长无效');
  assert.ok(clip.validate(), label + ' 关键帧无效');
  assert.ok(clip.tracks.length, label + ' 没有动画轨道');
  const unique = new Set();
  let hasMotion = false;

  for (const track of clip.tracks) {
    const id = label + ' / ' + track.name;
    assert.ok(!unique.has(track.name), id + ' 重复轨道');
    unique.add(track.name);
    const { nodeName, propertyName } = PropertyBinding.parseTrackName(track.name);
    const node = PropertyBinding.findNode(scene, nodeName);
    assert.ok(node?.isObject3D, id + ' 找不到对应节点');
    const size = propertySizes[propertyName];
    assert.ok(size, id + ' 属性异常');
    assert.equal(track.values.length, size * track.times.length, id + ' 关键帧数量不匹配');
    assert.ok(track.values.every(Number.isFinite), id + ' 存在无效数值');
    assert.ok(track.times.length > 0, id + ' 没有时间点');
    assert.ok(track.times[0] >= 0 && track.times.at(-1) <= clip.duration, id + ' 时间超出片段');
    for (let i = 1; i < track.times.length; i++) {
      assert.ok(track.times[i] > track.times[i - 1], id + ' 时间没有严格递增');
    }
    if (propertyName === 'scale')
      assert.ok(track.values.every((v) => v > 0), id + ' 存在非正缩放');
    if (propertyName === 'quaternion') {
      for (let i = 0; i < track.times.length; i++) {
        const values = track.values.subarray(i * 4, i * 4 + 4);
        assert.ok(Math.abs(Math.hypot(...values) - 1) < 1e-4, id + ' 四元数长度异常');
      }
    }
    for (let i = 1; i < track.times.length; i++) {
      for (let j = 0; j < size; j++) {
        if (Math.abs(track.values[i * size + j] - track.values[(i - 1) * size + j]) > 1e-5)
          hasMotion = true;
      }
    }
  }
  assert.ok(hasMotion, label + ' 没有可见姿态变化');

  const mixer = new AnimationMixer(scene);
  const action = mixer.clipAction(clip);
  action.play();
  mixer.setTime(clip.duration * 0.43);
  scene.updateMatrixWorld(true);
  for (const track of clip.tracks) {
    const { nodeName, propertyName } = PropertyBinding.parseTrackName(track.name);
    const node = PropertyBinding.findNode(scene, nodeName);
    assert.ok(node[propertyName].toArray().every(Number.isFinite), label + ' 播放后姿态无效');
  }
  mixer.stopAllAction();
  mixer.uncacheRoot(scene);
}

for (const file of ['yier.glb', 'bubu.glb']) {
  const bytes = await readFile(new URL('./models/' + file, import.meta.url));
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const { scene, animations } = await new GLTFLoader().parseAsync(data, '');
  assert.ok(scene?.getObjectByProperty('isMesh', true), file + ' 缺少网格');
  const bounds = new Box3().setFromObject(scene, true);
  assert.ok(!bounds.isEmpty() && bounds.max.distanceTo(bounds.min) > 0, file + ' 尺寸无效');
  const modelNodes = [];
  scene.traverse((node) => modelNodes.push(node.name));
  assert.ok(modelNodes.some((name) => name.includes('脸颊与额头')), file + ' 缺少三视图脸型模型');
  assert.ok(modelNodes.filter((name) => name.includes('圆腮红')).length === 2, file + ' 缺少角色腮红');
  const clips = new Map();
  for (const clip of animations) {
    assert.ok(!clips.has(clip.name), file + ' 有重名动作 ' + clip.name);
    clips.set(clip.name, clip);
  }
  for (const name of expected) {
    const clip = clips.get(name);
    assert.ok(clip, file + ' 缺少动作 ' + name);
    validateClip(scene, clip, file + ' / ' + name);
  }
  const player = playback(scene, animations);
  for (const name of expected) assert.ok(player.duration(name) > 0, file + ' 播放器未映射 ' + name);
  player.dispose();
  console.log(file, '12 个内置动作和 GLB 动画轨道通过');
}

const aliasCases = [
  ['rest', 'Idle'],
  ['greeting', 'Wave'],
  ['entrance', 'Walk'],
  ['dancing', 'Dance'],
  ['cuddle', 'Hug'],
  ['bubble tea', 'Tea'],
  ['celebrate', 'Cheer'],
  ['bashful', 'Shy'],
  ['surprise', 'Wow'],
  ['sleep', 'Nap'],
  ['yawn', 'Stretch'],
  ['sulk', 'Pout'],
  ['cola', 'Tea'],
  ['喝珍珠奶茶', 'Tea'],
  ['伸懒腰', 'Stretch'],
  ['噘嘴', 'Pout'],
];
for (const [clipName, tag] of aliasCases) {
  const root = new Group();
  const joint = new Group();
  joint.name = 'Joint';
  root.add(joint);
  const clip = new AnimationClip(clipName, 1.25, [
    new VectorKeyframeTrack('Joint.position', [0, 1.25], [0, 0, 0, 0.1, 0.2, 0.3]),
  ]);
  const player = playback(root, [clip]);
  assert.equal(player.duration(tag), 1.25, clipName + ' 没有映射到 ' + tag);
  assert.equal(player.update(tag, 0.4, 0, 1, true), true, clipName + ' 不能播放 ' + tag);
  player.dispose();
}
console.log(aliasCases.length + ' 个中英文动作别名通过');
