// Procedural, botanically-shaped 3D models: garden roses, silver-dollar eucalyptus,
// loose petals and a wax seal. Built from geometry (no downloads), so they load instantly.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PALETTE = {
  desertRose: new THREE.Color('#c8827a'),
  rosewood: new THREE.Color('#6e3439'),
  dustyRose: new THREE.Color('#d9a9a3'),
  dustySage: new THREE.Color('#a3b19b'),
  eucalyptus: new THREE.Color('#5e7f6e'),
};

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// seeded random so every device builds the exact same bouquet
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/** One petal: rounded obovate outline, cupped across, curled back at the lip. */
export function petalGeometry({ w = 1, h = 1, cup = 0.8, curl = 0.3, segs = 10, ruffle = 0.05, seed = 1 } = {}) {
  const g = new THREE.PlaneGeometry(1, 1, segs, segs);
  const p = g.attributes.position;
  const r = rng(seed);
  const ph = r() * 6.28;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;          // -1..1 across
    const v = p.getY(i) + 0.5;        // 0..1 base→tip
    const circle = Math.sqrt(Math.max(0, 1 - ((v - 0.52) / 0.52) ** 2));
    const half = (w / 2) * circle * (0.55 + 0.45 * smooth(0, 0.6, v));
    const x = u * half;
    const y = v * h;
    const xn = u;
    let z = -cup * xn * xn * w * 0.42;                        // cupped towards the flower's heart
    z += curl * Math.pow(Math.max(0, (v - 0.55) / 0.45), 2) * h * 0.45; // lip curls outward
    z += curl * xn * xn * Math.pow(v, 3) * w * 0.25;          // edges roll back at the top
    z += Math.sin(u * 5 + ph) * ruffle * v * v * w;           // slight natural ruffle
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

function paint(geo, fn) {
  const p = geo.attributes.position;
  const uv = geo.attributes.uv;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    fn(c, uv.getX(i), uv.getY(i), i);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/** A full garden rose (≈ 26 petals in a phyllotaxis spiral) as one merged geometry. */
export function roseGeometry({ color = PALETTE.dustyRose, petals = 26, seed = 3, openness = 1 } = {}) {
  const r = rng(seed);
  const parts = [];
  const base = color.clone().lerp(new THREE.Color('#7a3a3c'), 0.45);
  const heart = color.clone().multiplyScalar(0.72);
  const lip = color.clone().lerp(new THREE.Color('#fff4ef'), 0.38);
  const golden = 2.39996;
  const m = new THREE.Matrix4();
  for (let i = 0; i < petals; i++) {
    const t = i / (petals - 1);
    const w = THREE.MathUtils.lerp(0.32, 1.12, t) * (0.92 + r() * 0.16);
    const h = THREE.MathUtils.lerp(0.5, 0.95, t) * (0.92 + r() * 0.12);
    const g = petalGeometry({
      w, h,
      cup: THREE.MathUtils.lerp(1.35, 0.35, t),
      curl: THREE.MathUtils.lerp(0.0, 0.9, Math.pow(t, 1.4)) * openness,
      segs: 9, ruffle: 0.06, seed: seed * 31 + i,
    });
    const inner = 1 - t;
    paint(g, (c, u, v) => {
      const xn = Math.abs(u - 0.5) * 2;
      c.copy(base).lerp(color, smooth(0.0, 0.4, v));
      c.lerp(heart, inner * 0.55);
      c.lerp(lip, 0.45 * smooth(0.55, 1, v) * (0.4 + 0.6 * xn));
    });
    const lean = THREE.MathUtils.lerp(-0.22, 1.25 * openness, Math.pow(t, 1.7)) + (r() - 0.5) * 0.12;
    const radius = THREE.MathUtils.lerp(0.02, 0.24, t);
    const lift = THREE.MathUtils.lerp(0.16, -0.02, t);
    m.identity();
    m.multiply(new THREE.Matrix4().makeRotationY(i * golden + r() * 0.2));
    m.multiply(new THREE.Matrix4().makeTranslation(0, lift, radius));
    m.multiply(new THREE.Matrix4().makeRotationX(lean));
    g.applyMatrix4(m);
    parts.push(g);
  }
  // five sepals underneath
  const sepalCol = PALETTE.eucalyptus.clone().multiplyScalar(0.8);
  for (let i = 0; i < 5; i++) {
    const g = petalGeometry({ w: 0.22, h: 0.75, cup: 0.6, curl: 0.4, segs: 4, seed: 900 + i });
    paint(g, (c, u, v) => c.copy(sepalCol).lerp(PALETTE.dustySage, v * 0.4));
    m.identity();
    m.multiply(new THREE.Matrix4().makeRotationY(i * 1.2566 + 0.3));
    m.multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.12));
    m.multiply(new THREE.Matrix4().makeRotationX(1.95));
    g.applyMatrix4(m);
    parts.push(g);
  }
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  merged.computeBoundingSphere();
  return merged;
}

/** A sprig of silver-dollar eucalyptus: arching stem with paired round leaves. */
export function eucalyptusGeometry({ length = 3, seed = 5, leafScale = 1 } = {}) {
  const r = rng(seed);
  const pts = [];
  const bend = (r() - 0.5) * 0.9;
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    pts.push(new THREE.Vector3(Math.sin(t * 2.2) * bend * length * 0.35, t * length, Math.sin(t * 3) * 0.15));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const parts = [];
  const stem = new THREE.TubeGeometry(curve, 40, 0.022, 5, false);
  stem.deleteAttribute('uv');
  stem.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(stem.attributes.position.count * 2), 2));
  paint(stem, (c) => c.set('#6b5048'));
  parts.push(stem);

  const leafA = new THREE.Color('#5e7f6e');
  const leafB = new THREE.Color('#9fb3a6');
  const pairs = 11;
  const tangent = new THREE.Vector3();
  const q = new THREE.Quaternion();
  for (let i = 0; i < pairs; i++) {
    const t = 0.08 + (i / pairs) * 0.9;
    const pos = curve.getPointAt(t);
    curve.getTangentAt(t, tangent);
    const size = THREE.MathUtils.lerp(0.42, 0.16, t) * leafScale * (0.85 + r() * 0.3);
    for (const side of [-1, 1]) {
      const g = new THREE.CircleGeometry(size, 18);
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k), y = p.getY(k);
        const d = Math.sqrt(x * x + y * y) / size;
        p.setZ(k, -d * d * size * 0.28 + Math.sin(Math.atan2(y, x) * 3) * 0.02 * size);
      }
      g.computeVertexNormals();
      const tint = r();
      paint(g, (c, u, v) => {
        const d = Math.hypot(u - 0.5, v - 0.5) * 2;
        c.copy(leafA).lerp(leafB, 0.25 + tint * 0.35 + d * 0.25);
      });
      // orient: leaf faces sideways from stem, slightly toward camera
      const m = new THREE.Matrix4();
      const spin = i * 0.9 + (side > 0 ? 0 : Math.PI);
      m.makeTranslation(pos.x, pos.y, pos.z);
      q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      m.multiply(new THREE.Matrix4().makeRotationFromQuaternion(q));
      m.multiply(new THREE.Matrix4().makeRotationY(spin));
      m.multiply(new THREE.Matrix4().makeTranslation(0, 0, size * 0.75));
      m.multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2 + 0.5 + r() * 0.3));
      g.applyMatrix4(m);
      parts.push(g);
    }
  }
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  merged.computeBoundingSphere();
  return merged;
}

export function floraMaterial(sheen = '#ffe3de') {
  return new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.62,
    metalness: 0,
    sheen: 0.9,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(sheen),
  });
}

/** Loose falling petals as one InstancedMesh with per-instance colour and motion. */
export class PetalStorm {
  constructor(count, { spread = [10, 12, 6], palette } = {}) {
    const geo = petalGeometry({ w: 0.26, h: 0.3, cup: 0.9, curl: 0.4, segs: 8 });
    geo.translate(0, -0.15, 0);
    paint(geo, (c, u, v) => c.setRGB(1, 1, 1).lerp(new THREE.Color('#e9c6bf'), (1 - v) * 0.5));
    const mat = floraMaterial('#ffffff');
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.frustumCulled = false;
    this.spread = spread;
    this.data = [];
    const cols = palette || [PALETTE.dustyRose, PALETTE.desertRose, PALETTE.dustyRose, new THREE.Color('#ead2cc'), PALETTE.rosewood];
    const r = rng(77);
    for (let i = 0; i < count; i++) {
      this.data.push({
        p: new THREE.Vector3((r() - 0.5) * spread[0], (r() - 0.5) * spread[1], (r() - 0.5) * spread[2] - 1),
        rot: new THREE.Euler(r() * 6, r() * 6, r() * 6),
        spin: new THREE.Vector3((r() - 0.5) * 2, (r() - 0.5) * 2, (r() - 0.5) * 2),
        fall: 0.25 + r() * 0.45,
        sway: r() * 6.28,
        s: 0.6 + r() * 0.8,
      });
      this.mesh.setColorAt(i, cols[i % cols.length]);
    }
    this.dummy = new THREE.Object3D();
    this.center = new THREE.Vector3();
    this.wind = 0;
    this.sizeMul = 1;
  }
  update(dt, t) {
    const [sx, sy, sz] = this.spread;
    const d = this.dummy;
    for (let i = 0; i < this.data.length; i++) {
      const o = this.data[i];
      o.p.y -= o.fall * dt;
      o.p.x += (Math.sin(t * 0.6 + o.sway) * 0.25 + this.wind) * dt;
      o.p.z += Math.cos(t * 0.5 + o.sway) * 0.1 * dt;
      // wrap around a box that follows `center` (the camera)
      const ry = o.p.y - this.center.y;
      if (ry < -sy / 2) o.p.y += sy; else if (ry > sy / 2) o.p.y -= sy;
      const rx = o.p.x - this.center.x;
      if (rx < -sx / 2) o.p.x += sx; else if (rx > sx / 2) o.p.x -= sx;
      const rz = o.p.z - this.center.z;
      if (rz < -sz / 2) o.p.z += sz; else if (rz > sz / 2) o.p.z -= sz;
      o.rot.x += o.spin.x * dt; o.rot.y += o.spin.y * dt; o.rot.z += o.spin.z * dt;
      d.position.copy(o.p);
      d.rotation.copy(o.rot);
      d.scale.setScalar(o.s * this.sizeMul);
      d.updateMatrix();
      this.mesh.setMatrixAt(i, d.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Soft glowing dust motes. */
export function dustPoints(count, spread, color = '#f6d6cf') {
  const r = rng(11);
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (r() - 0.5) * spread[0];
    pos[i * 3 + 1] = (r() - 0.5) * spread[1];
    pos[i * 3 + 2] = (r() - 0.5) * spread[2];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const grd = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.35, 'rgba(255,255,255,.5)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = grd; x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.PointsMaterial({ size: 0.09, map: tex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 });
  return new THREE.Points(g, m);
}
