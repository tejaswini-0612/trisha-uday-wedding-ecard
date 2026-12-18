// A pressed wax seal in two halves (so it can crack open), with an embossed T & U monogram.
import * as THREE from 'three';
import { rng } from './models.js';
import { sealTextures } from './textures.js';

let shared;
function materials() {
  if (shared) return shared;
  const { map, bump } = sealTextures();
  const face = new THREE.MeshPhysicalMaterial({
    map, bumpMap: bump, bumpScale: 4, roughness: 0.38, clearcoat: 0.55, clearcoatRoughness: 0.35,
    emissive: new THREE.Color('#c8827a'), emissiveIntensity: 0, emissiveMap: bump,
  });
  const side = new THREE.MeshPhysicalMaterial({
    color: '#7d3b42', roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.4,
    emissive: new THREE.Color('#c8827a'), emissiveIntensity: 0,
  });
  shared = { face, side };
  return shared;
}

function half(radius, depth, start, seed) {
  const g = new THREE.CylinderGeometry(radius, radius * 1.04, depth, 64, 1, false, start, Math.PI);
  const p = g.attributes.position;
  const r = rng(seed);
  const bumps = Array.from({ length: 7 }, () => [r() * 6.28, 3 + Math.floor(r() * 6), r()]);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const d = Math.hypot(x, z);
    if (d > radius * 0.88) {
      const a = Math.atan2(z, x);
      let k = 1;
      for (const [ph, f, amp] of bumps) k += Math.sin(a * f + ph) * 0.018 * amp;
      p.setX(i, x * k * 1.06); p.setZ(i, z * k * 1.06);
      if (p.getY(i) > 0) p.setY(i, p.getY(i) * 0.55); // rounded, squashed wax lip
    }
  }
  g.computeVertexNormals();
  g.rotateX(Math.PI / 2); // cap faces +Z (towards camera)
  // project the face texture straight on, so the monogram reads upright
  const uv = g.attributes.uv, pp = g.attributes.position, span = radius * 2.3;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / span + 0.5, pp.getY(i) / span + 0.5);
  // the inner cut face
  const cut = new THREE.PlaneGeometry(depth * 0.8, radius * 2.1);
  return { g, cut };
}

export function createSeal(radius = 0.5) {
  const { face, side } = materials();
  const depth = radius * 0.32;
  const group = new THREE.Group();
  const halves = [];
  [0, Math.PI].forEach((start, i) => {
    const { g, cut } = half(radius, depth, start, 40 + i);
    // groups: 0 torso, 1 top cap (now facing +Z), 2 bottom cap
    const mesh = new THREE.Mesh(g, [side, face, side]);
    const cutMesh = new THREE.Mesh(cut, side);
    cutMesh.rotation.y = Math.PI / 2;
    const h = new THREE.Group();
    h.add(mesh, cutMesh);
    group.add(h);
    halves.push(h);
  });
  group.userData = { halves, face, side };
  return group;
}
