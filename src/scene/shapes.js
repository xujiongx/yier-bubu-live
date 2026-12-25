import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const pi = Math.PI,
  { clamp, lerp, smoothstep } = T.MathUtils;
export const cream = 0xffefd1,
  oak = 0xbb7042,
  wood = 0x8f4e34,
  pale = 0xf7bb77,
  leaf = 0x579865,
  dark = 0x3c2225,
  honey = 0xffb52d,
  coral = 0xf77556,
  mint = 0x72bbb1;
export const group = (parent, x = 0, y = 0, z = 0) => {
  let a = new T.Group();
  parent?.add(a);
  a.position.set(x, y, z);
  return a;
};
const mats = new Map(),
  cache = new Map(),
  sphere = new T.SphereGeometry(1, 26, 18);
function mat(c) {
  if (c.isMaterial) return c;
  if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.84 }));
  return mats.get(c);
}
export function mesh(p, geometry, c, x, y, z) {
  const m = new T.Mesh(geometry, mat(c));
  m.castShadow = m.receiveShadow = true;
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
export function box(p, c, x, y, z, w, h, d, r = 0.04) {
  const k = [w, h, d, r].join();
  if (!cache.has(k))
    cache.set(
      k,
      r
        ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2))
        : new T.BoxGeometry(w, h, d)
    );
  return mesh(p, cache.get(k), c, x, y, z);
}
export function ball(p, c, x, y, z, rx, ry = rx, rz = rx) {
  let m = mesh(p, sphere, c, x, y, z);
  m.scale.set(rx, ry, rz);
  return m;
}
export function cyl(p, c, x, y, z, rt, rb, h) {
  const k = 'c' + [rt, rb, h].join();
  if (!cache.has(k)) cache.set(k, new T.CylinderGeometry(rt, rb, h, 44));
  return mesh(p, cache.get(k), c, x, y, z);
}
export function ring(p, c, x, y, z, r, t) {
  return mesh(p, new T.TorusGeometry(r, t, 10, 64), c, x, y, z);
}
export function line(p, c, pts, r) {
  return mesh(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v))),
      Math.min(48, pts.length * 6),
      r,
      8,
      false
    ),
    c,
    0,
    0,
    0
  );
}
export function flower(p, x, y, z, s, c = cream) {
  let f = group(p, x, y, z);
  f.scale.setScalar(s);
  for (let i = 0; i < 6; i++) {
    const a = (pi * i) / 3;
    ball(f, c, 0.58 * Math.cos(a), 0.58 * Math.sin(a), 0, 0.396, 0.396, 0.226);
  }
  ball(f, honey, 0, 0, 0.216, 0.385, 0.385, 0.276);
  return f;
}
export function heart(p, x, y, z, r, c = 0xff5861) {
  const a = group(p, x, y, z);
  a.scale.setScalar(r);
  for (let s of [-1, 1]) ball(a, c, s * 0.38, 0, 0, 0.54, 0.86, 0.395).rotation.z = -s * 0.65;
  return a;
}
export function shadow(p, x, y, z, w, d, opacity = 0.32) {
  if (!cache.has('shadow')) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const a = cv.getContext('2d'),
      gr = a.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, '#441a11');
    gr.addColorStop(0.6, '#70352584');
    gr.addColorStop(1, '#5a211100');
    a.fillStyle = gr;
    a.fillRect(0, 0, 128, 128);
    cache.set('shadow', new T.CanvasTexture(cv));
  }
  const m = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: cache.get('shadow'),
      transparent: true,
      depthWrite: false,
      opacity,
    })
  );
  p.add(m);
  m.rotation.x = -pi / 2;
  m.position.set(x, y, z);
  return m;
}
export function cup(p, c = cream) {
  let a = group(p);
  cyl(a, c, 0, 0.127, 0, 0.166, 0.118, 0.25);
  ring(a, c, 0.16, 0.14, 0, 0.08, 0.027);
  ring(a, c, 0, 0.246, 0, 0.153, 0.016).rotation.x = pi / 2;
  cyl(a, 0x884124, 0, 0.252, 0, 0.143, 0.143, 0.009);
  return a;
}
export function pot(p, x, y, z, s, c = coral) {
  const a = group(p, x, y, z);
  a.scale.setScalar(s);
  cyl(a, c, 0, 0.205, 0, 0.275, 0.202, 0.41);
  cyl(a, c, 0, 0.387, 0, 0.302, 0.302, 0.088);
  ring(a, cream, 0, 0.31, 0, 0.26, 0.023).rotation.x = pi / 2;
  cyl(a, 0x673a27, 0, 0.426, 0, 0.263, 0.26, 0.026);
  return a;
}
