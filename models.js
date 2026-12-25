import { playback } from './playback.js';
import yier from './models/yier.glb';
import bubu from './models/bubu.glb';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { unzipSync } from 'three/addons/libs/fflate.module.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const $ = (id) => document.getElementById(id);
class ImportIssue extends Error {}
function canonical(path) {
  const segments = [];
  for (const part of path.replaceAll('\\', '/').split('/')) {
    if (part === '.' || part === '') continue;
    if (part === '..') segments.pop();
    else segments.push(part);
  }
  return segments.join('/').normalize('NFC');
}
async function loadModel(file) {
  let data = await file.arrayBuffer(),
    directory = '',
    files = {},
    urls = new Map(),
    missing = false;
  if (/\.zip$/i.test(file.name)) {
    let total = 0;
    files = unzipSync(new Uint8Array(data), {
      filter: (entry) => {
        if (
          entry.name.includes('__MACOSX') ||
          entry.name.endsWith('/') ||
          !/\.(gltf|glb|bin|png|webp|jpe?g|avif)$/i.test(entry.name)
        )
          return false;
        total += entry.originalSize;
        if (total > 256 * 1024 * 1024) throw new ImportIssue('解压后超过 256 MB，请选精简版模型。');
        return true;
      },
    });
    const keys = Object.keys(files)
      .filter((k) => /\.(glb|gltf)$/i.test(k))
      .sort((a, b) => a.length - b.length);
    const main = keys.find((k) => /(^|\/)scene\.(gltf|glb)$/i.test(k)) || keys[0];
    if (!main) throw new ImportIssue('压缩包内没有找到 .gltf 或 .glb 模型。');
    const bytes = files[main];
    data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    directory = main.slice(0, main.lastIndexOf('/') + 1);
  }
  const index = new Map(Object.keys(files).map((k) => [canonical(k), k]));
  const manager = new T.LoadingManager();
  manager.setURLModifier((uri) => {
    if (/^(blob:|data:)/i.test(uri)) return uri;
    const key = index.get(canonical(directory + decodeURIComponent(uri.split(/[?#]/)[0])));
    if (!key) {
      missing = true;
      throw new ImportIssue('模型缺少本地文件，请连同贴图和 .bin 文件一起打包。');
    }
    if (!urls.has(key)) {
      const ext = key.split('.').pop().toLowerCase();
      const mime =
        {
          png: 'image/png',
          jpg: 'image/jpeg',
          jpeg: 'image/jpeg',
          webp: 'image/webp',
          avif: 'image/avif',
        }[ext] || 'application/octet-stream';
      urls.set(key, URL.createObjectURL(new Blob([files[key]], { type: mime })));
    }
    return urls.get(key);
  });
  manager.onError = () => {
    missing = true;
  };
  try {
    const gltf = await new GLTFLoader(manager)
      .setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(data, '');
    if (missing) throw new ImportIssue('无法读取部分贴图，请检查压缩包中的文件。');
    const model = gltf.scene ?? gltf.scenes[0];
    let count = 0;
    model.traverse((m) => {
      if (m.isMesh) {
        count++;
        m.castShadow = true;
        m.receiveShadow = true;
      }
      if (m.isLight) m.visible = false;
    });
    if (!count) throw new ImportIssue('这个模型里没有可显示的物体。');
    model.animations = gltf.animations;
    return model;
  } catch (error) {
    if (/draco|ktx2/i.test(error.message))
      throw new ImportIssue('请改用不含 Draco 或 KTX2 压缩的 glTF 或 GLB。');
    throw error;
  } finally {
    urls.forEach((url) => URL.revokeObjectURL(url));
  }
}
async function importAsset(file, both) {
  const picture = /\.(png|jpe?g|webp)$/i.test(file.name);
  let asset;
  if (picture) {
    const url = URL.createObjectURL(file);
    try {
      const tex = await new T.TextureLoader().loadAsync(url);
      tex.colorSpace = T.SRGBColorSpace;
      asset = new T.Mesh(
        new T.PlaneGeometry(tex.image.width / tex.image.height, 1),
        new T.MeshBasicMaterial({
          map: tex,
          transparent: true,
          alphaTest: 0.035,
          side: T.DoubleSide,
        }),
      );
    } finally {
      URL.revokeObjectURL(url);
    }
  } else if (/\.(zip|glb)$/i.test(file.name)) asset = await loadModel(file);
  else throw new ImportIssue('请选择 GLB、glTF 压缩包或图片。');
  const b = new T.Box3().setFromObject(asset, true),
    size = b.getSize(new T.Vector3()),
    ctr = b.getCenter(new T.Vector3());
  const scale = Math.min((both ? 3.18 : 1.466) / size.x, 2.072 / size.y, 1.555 / size.z);
  if (b.isEmpty() || !isFinite(scale) || scale <= 0)
    throw new ImportIssue('无法判断模型尺寸，请换个文件。');
  const pivot = new T.Group();

  const centering = new T.Group();
  pivot.add(centering);
  centering.add(asset);
  centering.position.set(-ctr.x, -b.min.y, -ctr.z);
  pivot.performer = playback(asset, asset.animations);
  pivot.scale.setScalar(scale);
  pivot.userData = { picture, file: file.name, source: file, clipCount: asset.animations.length };
  return pivot;
}
// Store only files the visitor explicitly chooses to keep. Each local page has its own entry.
function openShelf() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('honey-house-residents', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('rooms');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function shelf(value) {
  const db = await openShelf();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('rooms', value === undefined ? 'readonly' : 'readwrite');
      const store = tx.objectStore('rooms'),
        key = location.pathname;
      const req =
        value === undefined
          ? store.get(key)
          : value === null
            ? store.delete(key)
            : store.put(value, key);
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export function installPicker(bears, say) {
  const picker = $('picker'),
    file = $('file'),
    drop = $('drop'),
    slots = [...document.querySelectorAll('.slot')],
    msg = $('message'),
    remember = $('remember'),
    swap = $('swap');
  let slot = 0,
    version = 0,
    write = Promise.resolve();
  function sync() {
    slots.forEach((el, i) => el.setAttribute('aria-pressed', String(i === slot)));
    const m = bears.getAsset(slot);
    msg.textContent =
      (m?.userData.clipCount
        ? m.userData.file + ' · ' + m.userData.clipCount + ' 个内置动作'
        : m?.userData.file) ??
      (slot === 2
        ? '一张合照或一个双人模型会整体移动。'
        : '用两份独立素材，两位住客就能各自互动。');
    $('edit').hidden = !m || m.userData.picture;
    $('yaw').value = m ? Math.round((m.rotation.y * 180) / Math.PI) : 0;
    $('degrees').textContent = $('yaw').value + '°';
    swap.hidden = !(bears.getAsset(0) && bears.getAsset(1));
  }
  function save() {
    const data = [];
    for (let n = 0; n < 3; n++) {
      const m = bears.getAsset(n);
      if (m) data.push({ slot: n, file: m.userData.source, angle: m.rotation.y });
    }
    const snapshot = remember.checked && data.length ? data : null;
    write = write
      .then(() => shelf(snapshot))
      .catch(() => {
        remember.checked = false;
        const note = snapshot
          ? '当前浏览器无法保存，角色仅在本页使用。'
          : '无法清除已保存的角色，请检查浏览器存储设置。';
        if (picker.open) msg.textContent = note;
        else say(note);
      });
    return write;
  }
  remember.onchange = () => {
    save();
  };
  $('yaw').oninput = () => {
    const m = bears.getAsset(slot);
    if (m) m.rotation.y = (Number($('yaw').value) * Math.PI) / 180;
    $('degrees').textContent = $('yaw').value + '°';
  };
  $('yaw').onchange = () => {
    if (remember.checked) save();
  };
  slots.forEach(
    (el, i) =>
      (el.onclick = () => {
        version++;
        slot = i;
        sync();
      }),
  );
  $('people').onclick = () => {
    sync();
    picker.showModal();
  };
  // A dialog's close event may arrive after it is opened again. Cancel the
  // current import at dismissal so a stale event cannot drop the next one.
  function dismissPicker() {
    version++;
    picker.close();
  }
  $('close').onclick = dismissPicker;
  picker.oncancel = () => {
    version++;
  };
  picker.onclick = (e) => {
    const r = picker.getBoundingClientRect();
    if (
      e.target === picker &&
      (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right)
    )
      dismissPicker();
  };
  $('restore').onclick = () => {
    version++;
    bears.replace(0, null);
    slot = 0;
    remember.checked = false;
    save();
    picker.close();
    say('一二和布布回家啦！');
  };
  swap.onclick = () => {
    version++;
    bears.swap();
    slot = 0;
    sync();
    if (remember.checked) save();
    picker.close();
    say('两位住客换了位置。');
  };
  // Commit both residents at once so a broken second file cannot replace just the first one.
  async function apply(entries, restoring = false) {
    const task = ++version,
      staged = [];
    if (!restoring) msg.textContent = '正在为新住客准备房间…';
    try {
      for (const entry of entries) {
        const asset = await importAsset(entry.file, entry.slot === 2);
        asset.rotation.y = entry.angle || 0;
        staged.push([entry.slot, asset]);
        if (task !== version) return;
      }
      for (const [n, asset] of staged) bears.replace(n, asset);
      staged.length = 0;
      slot = entries[0].slot;
      if (restoring) {
        remember.checked = true;
        if (picker.open) sync();
        return;
      }
      if (remember.checked) save();
      picker.close();
      say(entries.length === 2 ? '两位新住客搬进来啦！' : '新住客搬进来啦！');
    } catch (error) {
      if (task !== version) return;
      if (restoring) {
        say('上次的角色无法打开，请重新选择文件。');
        return;
      }
      msg.textContent =
        error instanceof ImportIssue
          ? error.message
          : '无法读取这个文件，请选带贴图的 GLB、glTF 压缩包或图片。';
    } finally {
      for (const [, asset] of staged) bears.dispose(asset);
    }
  }
  function load(list) {
    const files = Array.from(list);
    if (!files.length) return;
    if (files.length > 2) {
      version++;
      msg.textContent = '每次最多选择两个文件。';
      return;
    }
    return apply(files.map((f, i) => ({ slot: files.length === 2 ? i : slot, file: f })));
  }
  drop.onclick = () => file.click();
  file.onchange = () => {
    load(file.files);
    file.value = '';
  };
  drop.ondragover = (e) => {
    e.preventDefault();
    drop.classList.add('over');
  };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = (e) => {
    e.preventDefault();
    drop.classList.remove('over');
    load(e.dataTransfer.files);
  };
  shelf()
    .then((data) => {
      if (version === 0 && data?.length) return apply(data, true);
    })
    .catch(() => {
      remember.disabled = true;
      remember.parentElement.title = '浏览器未开放本地存储';
    });
}

export async function residents() {
  const bytes = [yier, bubu];
  const names = ['一二.glb', '布布.glb'];
  return Promise.all(
    bytes.map(async (data, i) => {
      const file = new File([data], names[i], { type: 'model/gltf-binary' });
      const model = await loadModel(file);
      model.performer = playback(model, model.animations);
      document.getElementById(i ? 'bubuDownload' : 'yierDownload').onclick = () => {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(file);
        link.download = file.name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      };
      return model;
    }),
  );
}
