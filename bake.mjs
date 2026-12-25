import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { writeFile } from 'node:fs/promises';
import { createToy } from './motion.js';

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
  async readAsDataURL(blob) {
    const bytes = Buffer.from(await blob.arrayBuffer());
    this.result = 'data:' + (blob.type || 'application/octet-stream') + ';base64,' + bytes.toString('base64');
    this.onloadend?.();
  }
};
for (const [index, name] of [[0, 'yier'], [1, 'bubu']]) {
  const { model, clips } = createToy(index);
  model.updateMatrixWorld(true);
  const exporter = new GLTFExporter();
  const data = await exporter.parseAsync(model, { binary: true, animations: clips, onlyVisible: false });
  await writeFile(new URL('./models/' + name + '.glb', import.meta.url), Buffer.from(data));
  console.log(name, clips.length, 'clips', Buffer.byteLength(data), 'bytes');
}
