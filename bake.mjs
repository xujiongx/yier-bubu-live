import { readFile } from 'node:fs/promises';
import { writeFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { AnimationClip, Group, QuaternionKeyframeTrack, VectorKeyframeTrack } from 'three';

globalThis.window = globalThis;
globalThis.THREE = { ...T, RoundedBoxGeometry };
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
  async readAsDataURL(blob) {
    const bytes = Buffer.from(await blob.arrayBuffer());
    this.result = `data:${blob.type || 'application/octet-stream'};base64,${bytes.toString('base64')}`;
    this.onloadend?.();
  }
};

for (const file of ['geometry.js', 'bears.js', 'motion.js'])
  vm.runInThisContext(await readFile(new URL('./character-source/' + file, import.meta.url), 'utf8'), {
    filename: file,
  });
Toy.fitWardrobe = () => {};

const durations = {
  Idle: 4.8, Wave: 1.8, Dance: 2.4, Hug: 3.6, Tea: 4.5, Walk: 2.8,
  Cheer: 2.4, Shy: 3, Wow: 2.2, Nap: 4.8, Stretch: 3.4, Pout: 2.8,
};
const poses = {
  Idle: 0, Wave: 1, Dance: 3, Hug: 7, Tea: 8, Walk: 2,
  Cheer: 2, Shy: 4, Wow: 5, Nap: 6, Stretch: 6, Pout: 4,
};
const positive = (value) => Math.max(0.0001, value);
function uniqueNames(root, prefix) {
  let index = 0;
  root.traverse((node) => {
    const base = node.name.replace(/[^\p{L}\p{N}_-]+/gu, '_') || 'Node';
    node.name = `${prefix}_${String(index++).padStart(3, '0')}_${base}`;
  });
  return index;
}
function capture(nodes) {
  const states = new Map();
  for (const node of nodes) {
    let shown = true;
    for (let parent = node; parent; parent = parent.parent) shown &&= parent.visible;
    const scale = shown ? node.scale : new T.Vector3(0.0001, 0.0001, 0.0001);
    states.set(node, {
      position: node.position.toArray(),
      quaternion: node.quaternion.toArray(),
      scale: scale.toArray().map(positive),
    });
  }
  return states;
}
function removeShaderOutlines(root) {
  const outlines = [];
  root.traverse((node) => {
    if (node.isMesh && node.name.includes('轮廓')) outlines.push(node);
  });
  for (const outline of outlines) outline.removeFromParent();
}
function applyState(nodes, states) {
  for (const node of nodes) {
    const state = states.get(node);
    node.position.fromArray(state.position);
    node.quaternion.fromArray(state.quaternion);
    node.scale.fromArray(state.scale);
    node.visible = true;
  }
}
function tracksFor(name, duration, frames, base) {
  const times = new Float32Array(frames.map((frame) => frame.time));
  const tracks = [];
  for (const [node, initial] of base) {
    for (const property of ['position', 'quaternion', 'scale']) {
      const values = frames.flatMap((frame) => frame.states.get(node)[property]);
      const width = property === 'quaternion' ? 4 : 3;
      let changed = false;
      for (let i = 0; i < values.length && !changed; i++)
        changed = Math.abs(values[i] - initial[property][i % width]) > 1e-5;
      if (!changed) continue;
      const trackName = node.name + '.' + property;
      tracks.push(
        property === 'quaternion'
          ? new QuaternionKeyframeTrack(trackName, times, values)
          : new VectorKeyframeTrack(trackName, times, values),
      );
    }
  }
  return new AnimationClip(name, duration, tracks);
}
async function exportCharacter(index, filename) {
  const rig = Toy.makeBear(index);
  rig.root.name = 'Character';
  rig.shade = { material: { opacity: 1 } };
  rig.feetShadow = [-1, 1].map(() => ({ material: { opacity: 1 }, position: { x: 0 } }));
  const scene = new Group();
  scene.name = index ? 'Bubu' : 'Yier';
  scene.add(rig.root);
  const nodeCount = uniqueNames(scene, index ? 'Bubu' : 'Yier');
  const nodes = [];
  rig.root.traverse((node) => nodes.push(node));
  removeShaderOutlines(rig.root);

  Toy.pose(rig, 0, 0, 0, 1, 0, true, true);
  scene.updateMatrixWorld(true);
  const base = capture(nodes);
  const clips = [];
  for (const [name, duration] of Object.entries(durations)) {
    const frames = [];
    const count = Math.ceil(duration * 24);
    for (let frame = 0; frame <= count; frame++) {
      const time = (duration * frame) / count;
      Toy.pose(rig, poses[name], time, time / duration, 1 / 24, 0, true, true);
      scene.updateMatrixWorld(true);
      frames.push({ time, states: capture(nodes) });
      rig.root.traverse((node) => {
        node.visible = true;
      });
    }
    clips.push(tracksFor(name, duration, frames, base));
  }
  Toy.pose(rig, 0, 0, 0, 1, 0, true, true);
  scene.updateMatrixWorld(true);
  applyState(nodes, capture(nodes));

  const data = await new GLTFExporter().parseAsync(scene, {
    binary: true,
    animations: clips,
    onlyVisible: false,
  });
  await writeFile(new URL('./models/' + filename, import.meta.url), Buffer.from(data));
  console.log(filename, nodeCount, 'nodes,', clips.length, 'clips,', Buffer.byteLength(data), 'bytes');
}

await exportCharacter(0, 'yier.glb');
await exportCharacter(1, 'bubu.glb');
