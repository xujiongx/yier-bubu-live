import * as T from 'three';
import './styles/index.css';
import { buildRoom } from './scene/room.js';
import { friends } from './interactions/friends.js';
import { clamp } from './scene/shapes.js';
import { createPureResidents } from './characters/code-actors.js';
import { createSound } from './audio/sound.js';
import { bindSoundControls } from './audio/controls.js';
const $ = (id) => document.getElementById(id),
  canvas = $('view');
let toastKey;
function say(msg, { announceOnly = false } = {}) {
  clearTimeout(toastKey);
  $('notice').textContent = msg;
  $('notice').classList.toggle('show', !announceOnly);
  if (announceOnly) return;
  toastKey = setTimeout(() => $('notice').classList.remove('show'), 2100);
}
async function run() {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
  const sound = createSound(say);
  bindSoundControls(sound);
  const home = buildRoom(scene),
    bears = friends(home, say, createPureResidents(), sound);
  const { room, win, sofa, clock, frame, lamp, plant, table, radio } = home;
  const roomView = { az: 0.32, el: 0.29, zoom: 1 };
  let { az, el, zoom } = roomView;
  let night = false,
    lit = true;
  let portrait = false;
  let roomFraction, roomOffset;
  function measureRoomSpace() {
    const header = document.querySelector('header').getBoundingClientRect();
    const tools = document.querySelector('.tools').getBoundingClientRect();
    const nav = document.querySelector('nav').getBoundingClientRect();
    const gap = innerHeight * 0.025;
    // The tall corner can rise beside the title as the window gets wider.
    const clearance = Math.max(0, innerWidth / 2 - header.right - innerHeight * 0.34);
    const top = Math.max(innerHeight * 0.085, tools.bottom, header.bottom + gap - clearance);
    const bottom = Math.max(innerHeight * 0.14, innerHeight - nav.top + gap);
    roomFraction = Math.max(0.4, 1 - (top + bottom) / innerHeight);
    roomOffset = (top - bottom) / (2 * innerHeight);
  }
  function cameraView() {
    const ratio = innerWidth / innerHeight;
    const sinAz = Math.sin(az),
      cosAz = Math.cos(az),
      sinEl = Math.sin(el),
      cosEl = Math.cos(el);
    // Project the plinth and walls onto the screen so a steeper orbit still fits.
    const width = 8.5 * cosAz + 6.5 * sinAz;
    const depth = 8.5 * sinAz + 6.5 * cosAz;
    const height = 4.85 * cosEl + depth * sinEl;
    const span = portrait
      ? Math.max(5.43, 5.31 / ratio) / zoom
      : Math.max(height / roomFraction, width / (0.92 * ratio)) / zoom;
    const offset = portrait ? 0 : span * roomOffset;
    camera.top = span / 2 + offset;
    camera.bottom = -span / 2 + offset;
    camera.right = (span * ratio) / 2;
    camera.left = -camera.right;
    const x = portrait ? -0.397 : -0.1,
      y = portrait ? 1.12 : 1.855,
      z = portrait ? 0.81 : -0.1;
    camera.position.set(x + 21 * sinAz * cosEl, y + 21 * sinEl, z + 21 * cosAz * cosEl);
    camera.lookAt(x, y, z);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function resize() {
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, 2600 / Math.max(innerWidth, innerHeight)));
    renderer.setSize(innerWidth, innerHeight);
    if (!portrait) measureRoomSpace();
    cameraView();
  }
  resize();
  window.addEventListener('resize', resize);
  function viewMode(next) {
    portrait = next;
    document.body.classList.toggle('portrait', next);
    $('focus').setAttribute('aria-pressed', String(next));
    $('focus').querySelector('span').textContent = next ? '全景' : '特写';
    $('focus').title = next ? '查看全景' : '查看特写';
    $('focus').setAttribute('aria-label', $('focus').title);
  }
  function closeUp() {
    viewMode(true);
    az = 0.303;
    el = 0.268;
    zoom = 1;
    cameraView();
  }
  $('focus').onclick = () => (portrait ? reset() : closeUp());
  function reset() {
    viewMode(false);
    ({ az, el, zoom } = roomView);
    measureRoomSpace();
    cameraView();
  }
  function setTime() {
    night = !night;
    sound.setNight(night);
    lit = true;
    home.lighting(night, lit);
    document.body.classList.toggle('night', night);
    $('time').querySelector('span').textContent = night ? '白天' : '夜晚';
    $('time').setAttribute('aria-pressed', String(night));
    $('time').querySelector('svg').innerHTML = night
      ? '<circle cx="14" cy="14" r="7" fill="#ffc833"/><path stroke="#ffdf89" d="M14 1v3m0 20v3M1 14h3m20 0h3M5 5l2 2m14 14 2 2M5 23l2-2M21 7l2-2"/>'
      : moon;
  }
  const moon = $('time').querySelector('svg').innerHTML;
  home.lighting(night, lit);
  function toggleLight() {
    lit = !lit;
    sound.effect('switch');
    home.lighting(night, lit);
    say(lit ? '留一盏暖灯。' : '灯关好啦。');
  }
  $('reset').onclick = reset;
  $('time').onclick = setTime;
  $('hug').onclick = bears.hug;
  $('walk').onclick = bears.walk;
  $('dance').onclick = bears.dance;
  $('tea').onclick = bears.tea;
  const tray = $('moods'),
    emotes = $('emotes');
  function hideMoods(focus = false) {
    tray.hidden = true;
    emotes.setAttribute('aria-expanded', 'false');
    if (focus) emotes.focus({ preventScroll: true });
  }
  emotes.onclick = () => {
    if (!tray.hidden) return hideMoods(true);
    tray.hidden = false;
    emotes.setAttribute('aria-expanded', 'true');
    tray.querySelector('[data-clip]').focus({ preventScroll: true });
  };
  for (const btn of tray.querySelectorAll('[data-clip]')) {
    btn.onclick = () => {
      const who = tray.querySelector('input[name=who]:checked').value;
      hideMoods(true);
      if (bears.emote(btn.dataset.clip, who, $('loop').checked) && !portrait) closeUp();
    };
  }
  $('stopMood').onclick = () => {
    bears.stopEmotes();
    hideMoods(true);
  };
  document.addEventListener('pointerdown', (e) => {
    if (!tray.hidden && !tray.contains(e.target) && !emotes.contains(e.target)) hideMoods();
  });
  document.addEventListener('focusin', (e) => {
    if (!tray.hidden && !tray.contains(e.target) && !emotes.contains(e.target)) hideMoods();
  });
  function capture() {
    sound.effect('shutter');
    renderer.render(scene, camera);
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext('2d'),
      r = Math.max(out.width, out.height);
    const grad = ctx.createRadialGradient(
      out.width * 0.5,
      out.height * 0.36,
      0,
      out.width * 0.5,
      out.height * 0.4,
      r * 0.72,
    );
    grad.addColorStop(0, night ? '#635887' : '#fffaf0');
    grad.addColorStop(1, night ? '#272644' : '#ffe8be');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    out.toBlob((blob) => {
      if (!blob) return say('图片生成失败，请重新拍照。');
      const a = document.createElement('a');
      a.download = document.title + '-' + Date.now() + '.png';
      a.href = URL.createObjectURL(blob);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 9000);
      say('咔嚓，留住这一刻！');
    }, 'image/png');
  }
  $('photo').onclick = capture;
  const actions = new Map([
    [bears.spots[0], ['打招呼', () => bears.greet(0)]],
    [bears.spots[1], ['打招呼', () => bears.greet(1)]],
    [lamp, ['开关台灯', toggleLight]],
    [radio, ['跳舞或休息', bears.dance]],
    [win, ['切换昼夜', setTime]],
    [table, ['下午茶', bears.tea]],
    [plant, ['浇水', bears.waterPot]],
    [sofa, ['抱抱', bears.hug]],
    [
      clock,
      [
        '现在几点',
        () => {
          sound.effect('tap');
          say(new Date().toLocaleTimeString('zh-CN'));
        },
      ],
    ],
    [frame, ['拍一张照片', capture]],
  ]);
  for (const c of home.cups) actions.set(c, ['下午茶', bears.tea]);
  const ray = new T.Raycaster(),
    point = new T.Vector2(),
    pointers = new Map(),
    tooltip = $('tooltip');
  function pick(e) {
    point.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    ray.setFromCamera(point, camera);
    for (const { object } of ray.intersectObject(room, true)) {
      let m = object,
        visible = true,
        act = null;
      while (m) {
        if (!m.visible) visible = false;
        if (actions.has(m)) act = actions.get(m);
        m = m.parent;
      }
      if (!visible || (object.material?.depthWrite === false && !act)) continue;
      return act;
    }
  }
  let start,
    moved = false,
    length = 0;
  function pinch() {
    let [a, b] = pointers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    tooltip.hidden = true;
    if (pointers.size === 1) {
      start = { x: e.clientX, y: e.clientY, az, el };
      moved = false;
    } else {
      moved = true;
      length = pinch();
    }
    canvas.style.cursor = 'grabbing';
  };
  canvas.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) {
      if (e.pointerType !== 'mouse') return;
      const act = pick(e);
      canvas.style.cursor = act ? 'pointer' : 'grab';
      tooltip.hidden = !act;
      if (act) {
        tooltip.textContent = act[0];
        tooltip.style.left = Math.min(e.clientX + 12, innerWidth - 126) + 'px';
        tooltip.style.top = Math.max(7, e.clientY - 38) + 'px';
      }
      return;
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size > 1) {
      let d = pinch();
      zoom = clamp((zoom * d) / Math.max(1, length), 0.76, 2.25);
      length = d;
    } else {
      const dx = e.clientX - start.x,
        dy = e.clientY - start.y;
      if (Math.hypot(dx, dy) > 5) moved = true;
      if (moved) {
        az = clamp(start.az - dx * 0.006, 0.045, 1.505);
        el = clamp(start.el + dy * 0.006, 0.125, 1.22);
      }
    }
    cameraView();
  };
  canvas.onpointerleave = () => (tooltip.hidden = true);
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    if (!pointers.delete(e.pointerId)) return;
    if (!moved && e.type === 'pointerup') pick(e)?.[1]();
    if (pointers.size === 1) start = { ...pointers.values().next().value, az, el };
    canvas.style.cursor = 'grab';
  };
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoom = clamp(zoom * Math.exp(-e.deltaY * (e.deltaMode ? 0.032 : 0.0012)), 0.76, 2.25);
      cameraView();
      tooltip.hidden = true;
    },
    { passive: false },
  );
  window.addEventListener('keydown', (e) => {
    if (!tray.hidden) {
      if (e.key === 'Escape') hideMoods(true);
      return;
    }
    switch (e.key) {
      case 'ArrowLeft':
        az = clamp(az - 0.11, 0.045, 1.505);
        break;
      case 'ArrowRight':
        az = clamp(az + 0.11, 0.045, 1.505);
        break;
      case 'ArrowUp':
        el = clamp(el + 0.08, 0.125, 1.22);
        break;
      case 'ArrowDown':
        el = clamp(el - 0.08, 0.125, 1.22);
        break;
      case '+':
      case '=':
        zoom = Math.min(2.25, zoom * 1.1);
        break;
      case '-':
        zoom = Math.max(0.76, zoom / 1.1);
        break;
      case '0':
        reset();
        break;
      default:
        return;
    }
    e.preventDefault();
    cameraView();
  });
  let minute = -1,
    previous = -100;
  function update(ms) {
    if (ms - previous < 1000 / 44) {
      requestAnimationFrame(update);
      return;
    }
    previous = ms;
    if (minute !== Math.floor(Date.now() / 60000)) {
      home.clockTick();
      minute = Math.floor(Date.now() / 60000);
    }
    bears.tick(ms * 0.001, az, el);
    renderer.render(scene, camera);
    requestAnimationFrame(update);
  }
  update(performance.now());
  document.body.dataset.ready = 'true';
}
run().catch((error) => {
  $('fallback').hidden = false;
  console.error(error);
  throw error;
});
