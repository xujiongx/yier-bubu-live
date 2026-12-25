const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAEklEQVR4nGNoeDPlPzJmIF0AAFVWL/EKBZhjAAAAAElFTkSuQmCC',
  'base64',
);
async function fixtures() {
  const { zipSync } = await import(
    pathToFileURL(require.resolve('three/addons/libs/fflate.module.js'))
  );
  const bin = Buffer.from(
    new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.5, 1]).buffer,
  );
  const scene = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1 }, material: 0 }] }],
    materials: [{ doubleSided: true, pbrMetallicRoughness: { baseColorFactor: [0.4, 1, 0.3, 1] } }],
    buffers: [{ byteLength: bin.length }],
    bufferViews: [
      { buffer: 0, byteLength: 36 },
      { buffer: 0, byteOffset: 36, byteLength: 24 },
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 3,
        type: 'VEC3',
        max: [0.5, 1, 0],
        min: [-0.5, 0, 0],
      },
      { bufferView: 1, componentType: 5126, count: 3, type: 'VEC2' },
    ],
  };
  const str = JSON.stringify(scene),
    json = Buffer.from(str.padEnd(Math.ceil(str.length / 4) * 4, ' '));
  const header = Buffer.alloc(20),
    chunk = Buffer.alloc(8);
  [0x46546c67, 2, 28 + json.length + bin.length, json.length, 0x4e4f534a].forEach((v, i) =>
    header.writeUInt32LE(v, i * 4),
  );
  chunk.writeUInt32LE(bin.length, 0);
  chunk.writeUInt32LE(0x004e4942, 4);
  const glb = Buffer.concat([header, json, chunk, bin]);
  scene.buffers[0].uri = 'scene.bin';
  scene.materials[0].pbrMetallicRoughness.baseColorTexture = { index: 0 };
  scene.textures = [{ source: 0 }];
  scene.images = [{ uri: 'textures/light%20green.png' }];
  const zip = Buffer.from(
    zipSync({
      'model/scene.gltf': Buffer.from(JSON.stringify(scene)),
      'model/scene.bin': bin,
      'model/textures/light green.png': png,
    }),
  );
  return { glb, zip };
}
(async () => {
  const { glb, zip } = await fixtures();
  const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1024, height: 716 }, offline: true });
    p.setDefaultTimeout(25000);
    const errors = [];
    p.on('pageerror', (err) => {
      errors.push(err.message);
      console.error(err);
    });
    p.on('console', (m) => {
      if (m.type() === 'error') console.error(m.text());
    });
    await p.goto(pathToFileURL(__dirname + '/index.html').href);
    await p.waitForFunction(() => document.body.dataset.ready === 'true');
    async function checkName() {
      assert.equal(await p.title(), '一二布布的小家');
      assert.equal(await p.innerText('#title'), '一二布布的小家');
    }
    await checkName();
    const click = (id) => p.evaluate((id) => document.getElementById(id).click(), id);
    await p.mouse.click(419, 378);
    assert.match(await p.innerText('#notice'), /给你留了块饼干/);
    await click('hug');
    assert.match(await p.innerText('#notice'), /充满电/);
    await click('tea');
    assert.match(await p.innerText('#notice'), /饼干/);
    await click('dance');
    assert.equal(await p.innerText('#dance'), '休息');
    await click('dance');
    await click('time');
    assert.equal(await p.getAttribute('#time', 'aria-pressed'), 'true');
    await click('time');
    const [d] = await Promise.all([p.waitForEvent('download'), click('photo')]);
    assert.equal(await d.failure(), null);
    assert.match(d.suggestedFilename(), /^一二布布的小家-[0-9]+[.]png$/);
    assert.ok(fs.statSync(await d.path()).size > 30000);
    console.log('Offline scene, interactions and snapshot passed');
    async function load(slot, name, buffer, mimeType) {
      await click('people');
      await p.evaluate((n) => document.querySelectorAll('.slot')[n].click(), slot);
      await p.setInputFiles('#file', { name, buffer, mimeType });
      await p.waitForFunction(
        () =>
          !document.getElementById('picker').open ||
          !document.getElementById('message').innerText.startsWith('正在'),
      );
      assert.equal(await p.locator('#picker').isVisible(), false, await p.innerText('#message'));
      await checkName();
      console.log(name, 'passed');
    }
    await load(0, 'triangle.glb', glb, 'model/gltf-binary');
    await load(1, 'textured.zip', zip, 'application/zip');
    await click('people');
    assert.ok(await p.locator('#yaw').isVisible());
    await p.locator('#yaw').fill('50');
    assert.match(await p.innerText('#degrees'), /50/);
    await click('close');
    // Recreate a queued close event from the previous visit while the next
    // image import is still decoding. It must not cancel the new selection.
    await p.evaluate(() => {
      document.querySelector('#file').addEventListener(
        'change',
        () => {
          document.querySelector('#picker').dispatchEvent(new Event('close'));
        },
        { once: true },
      );
    });
    await load(2, 'duo.png', png, 'image/png');
    await click('people');
    await p.setInputFiles('#file', {
      name: 'bad.glb',
      mimeType: 'model/gltf-binary',
      buffer: Buffer.from('bad'),
    });
    await p.waitForFunction(() => document.querySelector('#message').innerText.includes('无法'));
    await click('restore');
    await checkName();
    await click('people');
    await p.check('#remember');
    const first = { name: 'actor-one.png', buffer: png, mimeType: 'image/png' };
    const other = { name: 'actor-two.glb', buffer: glb, mimeType: 'model/gltf-binary' };
    await p.setInputFiles('#file', [first, other]);
    await p.locator('#picker').waitFor({ state: 'hidden' });
    await click('people');
    assert.equal(await p.innerText('#message'), 'actor-one.png');
    await p.setInputFiles('#file', [other, { ...first, buffer: Buffer.from('invalid') }]);
    await p.waitForFunction(() => document.getElementById('message').innerText.includes('无法'));
    await p.locator('.slot').first().click();
    assert.equal(await p.innerText('#message'), 'actor-one.png');
    await click('swap');
    await p.waitForFunction(async () => {
      const db = await new Promise((resolve) => {
        const op = indexedDB.open('honey-house-residents');
        op.onsuccess = () => resolve(op.result);
      });
      const value = await new Promise((resolve) => {
        const req = db.transaction('rooms').objectStore('rooms').get(location.pathname);
        req.onsuccess = () => resolve(req.result);
      });
      db.close();
      return value?.[0]?.file.name === 'actor-two.glb';
    });
    await p.reload();
    await p.waitForFunction(() => document.getElementById('remember').checked);
    await checkName();
    await click('people');
    assert.ok(await p.isChecked('#remember'));
    assert.equal(await p.innerText('#message'), 'actor-two.glb');
    await p.locator('.slot').nth(1).click();
    assert.equal(await p.innerText('#message'), 'actor-one.png');
    await click('restore');
    console.log('Two-file replacement, rollback, switching sides and page reload passed');
    assert.deepEqual(errors, []);
    console.log('Angle, error handling and restore passed');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
